import { getCitySlug } from "../cities.js";
import { formatDateForLookup } from "../date-time.js";
import { getItemsByPrefix, getManualTimings, setManualTimings } from "../storage.js";
import { parseCSVRow, validateDate, validateTimings } from "../validation.js";

const EXPECTED_CSV_HEADERS = [
    "date", "city", "seher", "imsak", "gunes", "ogle", "ikindi", "aksam", "yatsi", "yatsiSonu",
];

async function countOverwrites(validEntries) {
    const cache = new Map();
    let count = 0;
    for (const entry of validEntries) {
        const slug = getCitySlug(entry.city);
        const monthKey = entry.date.slice(0, 7);
        const suffix = `suleymaniye:${slug}:${monthKey}`;
        if (!cache.has(suffix)) {
            cache.set(suffix, (await getManualTimings(suffix)) || {});
        }
        if (cache.get(suffix)[entry.date]) {
            count++;
        }
    }
    return count;
}

function formatPreviewSummary(validCount, errors, overwriteCount) {
    const lineInfo = errors.length > 0 ? ` (satırlar: ${errors.map((e) => e.line).join(", ")})` : "";
    return `${validCount} gün geçerli, ${errors.length} gün hatalı${lineInfo}. Aynı gün zaten varsa: ${overwriteCount} kayıt üzerine yazılacak.`;
}

export async function previewJsonImport(jsonText, fallbackCity = "Adana") {
    let parsed;
    try {
        parsed = JSON.parse(jsonText);
    } catch {
        return {
            validEntries: [],
            errors: [{ line: 1, reason: "Geçersiz JSON sözdizimi." }],
            overwriteCount: 0,
            summaryText: "0 gün geçerli, 1 gün hatalı (satırlar: 1). Aynı gün zaten varsa: 0 kayıt üzerine yazılacak.",
        };
    }

    if (!parsed || typeof parsed !== "object" || Number(parsed.schemaVersion) !== 1 || !parsed.days || typeof parsed.days !== "object") {
        return {
            validEntries: [],
            errors: [{ line: 1, reason: "schemaVersion=1 ve days nesnesi zorunludur." }],
            overwriteCount: 0,
            summaryText: "0 gün geçerli, 1 gün hatalı (satırlar: 1). Aynı gün zaten varsa: 0 kayıt üzerine yazılacak.",
        };
    }

    const city = String(parsed.city || fallbackCity).trim();
    const validEntries = [];
    const errors = [];
    let rowIdx = 1;

    for (const [dateKey, dayObj] of Object.entries(parsed.days)) {
        rowIdx++;
        if (!validateDate(dateKey)) {
            errors.push({ line: rowIdx, reason: `Geçersiz tarih: ${dateKey}` });
            continue;
        }
        const check = validateTimings(dayObj);
        if (!check.valid) {
            errors.push({ line: rowIdx, reason: check.error });
            continue;
        }
        validEntries.push({ date: dateKey, city, timings: check.timings });
    }

    const overwriteCount = await countOverwrites(validEntries);
    return {
        validEntries,
        errors,
        overwriteCount,
        summaryText: formatPreviewSummary(validEntries.length, errors, overwriteCount),
    };
}

export async function previewCsvImport(csvText) {
    const rawLines = String(csvText || "").split(/\r?\n/);
    const nonEmpty = rawLines
        .map((text, idx) => ({ text: text.trim(), line: idx + 1 }))
        .filter((item) => item.text.length > 0);

    if (nonEmpty.length < 2) {
        return {
            validEntries: [],
            errors: [{ line: 1, reason: "Başlık satırı ve en az 1 veri satırı zorunludur." }],
            overwriteCount: 0,
            summaryText: "0 gün geçerli, 1 gün hatalı (satırlar: 1). Aynı gün zaten varsa: 0 kayıt üzerine yazılacak.",
        };
    }

    const headers = nonEmpty[0].text.split(",").map((h) => h.trim());
    const missingHeader = EXPECTED_CSV_HEADERS.some((h, i) => headers[i] !== h);
    if (missingHeader) {
        return {
            validEntries: [],
            errors: [{ line: nonEmpty[0].line, reason: "CSV başlık sırası hatalı." }],
            overwriteCount: 0,
            summaryText: `0 gün geçerli, 1 gün hatalı (satırlar: ${nonEmpty[0].line}). Aynı gün zaten varsa: 0 kayıt üzerine yazılacak.`,
        };
    }

    const validEntries = [];
    const errors = [];

    for (let i = 1; i < nonEmpty.length; i++) {
        const { text, line } = nonEmpty[i];
        const parsed = parseCSVRow(text, headers);
        if (!parsed.valid) {
            errors.push({ line, reason: parsed.error });
            continue;
        }
        validEntries.push({ date: parsed.date, city: parsed.city, timings: parsed.timings });
    }

    const overwriteCount = await countOverwrites(validEntries);
    return {
        validEntries,
        errors,
        overwriteCount,
        summaryText: formatPreviewSummary(validEntries.length, errors, overwriteCount),
    };
}

export async function commitImportEntries(validEntries) {
    const grouped = new Map();
    for (const entry of validEntries) {
        const slug = getCitySlug(entry.city);
        const monthKey = entry.date.slice(0, 7);
        const suffix = `suleymaniye:${slug}:${monthKey}`;
        if (!grouped.has(suffix)) grouped.set(suffix, {});
        grouped.get(suffix)[entry.date] = entry.timings;
    }

    for (const [suffix, newDays] of grouped.entries()) {
        const existing = (await getManualTimings(suffix)) || {};
        await setManualTimings(suffix, { ...existing, ...newDays });
    }
    return validEntries.length;
}

export async function buildExportPayload(city) {
    const slug = getCitySlug(city);
    const items = await getItemsByPrefix(`manual:suleymaniye:${slug}:`);
    const days = {};
    for (const monthMap of Object.values(items)) {
        if (monthMap && typeof monthMap === "object") {
            Object.assign(days, monthMap);
        }
    }
    return {
        schemaVersion: 1,
        source: "suleymaniye-manual",
        city,
        days,
    };
}

export async function exportManualCityJson(
    city,
    todayStr = formatDateForLookup(new Date()),
    { download = true } = {}
) {
    const payload = await buildExportPayload(city);
    const slug = getCitySlug(city);
    const filename = `suleymaniye-${slug}-${todayStr}.json`;
    const jsonText = JSON.stringify(payload, null, 2);

    if (download && typeof document !== "undefined" && typeof URL?.createObjectURL === "function") {
        const blob = new Blob([jsonText], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    return { filename, jsonText, payload };
}

export function initImportController({ getActiveCity, onDataChanged }) {
    const jsonBtn = document.getElementById("import-json-btn");
    const csvBtn = document.getElementById("import-csv-btn");
    const jsonInput = document.getElementById("import-json-file");
    const csvInput = document.getElementById("import-csv-file");
    const exportBtn = document.getElementById("export-manual-btn");
    const previewBox = document.getElementById("import-preview-box");
    const previewText = document.getElementById("import-preview-text");
    const confirmBtn = document.getElementById("import-confirm-btn");
    const cancelBtn = document.getElementById("import-cancel-btn");

    let pendingEntries = [];

    const readFileAndPreview = (file, mode) => {
        const reader = new FileReader();
        reader.onload = async () => {
            const text = String(reader.result || "");
            const res =
                mode === "json"
                    ? await previewJsonImport(text, getActiveCity())
                    : await previewCsvImport(text);
            pendingEntries = res.validEntries;
            if (previewText) previewText.textContent = res.summaryText;
            if (previewBox) previewBox.hidden = false;
        };
        reader.readAsText(file, "utf-8");
    };

    if (jsonBtn && jsonInput) {
        jsonBtn.addEventListener("click", () => jsonInput.click());
        jsonInput.addEventListener("change", () => {
            const file = jsonInput.files?.[0];
            jsonInput.value = "";
            if (file) readFileAndPreview(file, "json");
        });
    }

    if (csvBtn && csvInput) {
        csvBtn.addEventListener("click", () => csvInput.click());
        csvInput.addEventListener("change", () => {
            const file = csvInput.files?.[0];
            csvInput.value = "";
            if (file) readFileAndPreview(file, "csv");
        });
    }

    if (confirmBtn) {
        confirmBtn.addEventListener("click", async () => {
            if (pendingEntries.length > 0) {
                await commitImportEntries(pendingEntries);
                pendingEntries = [];
                if (previewBox) previewBox.hidden = true;
                onDataChanged?.();
            }
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener("click", () => {
            pendingEntries = [];
            if (previewBox) previewBox.hidden = true;
        });
    }

    if (exportBtn) {
        exportBtn.addEventListener("click", async () => {
            await exportManualCityJson(getActiveCity());
        });
    }
}
