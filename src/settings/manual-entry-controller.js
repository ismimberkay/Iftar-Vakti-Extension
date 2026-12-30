import { getCitySlug } from "../cities.js";
import { formatDateForLookup } from "../date-time.js";
import { getManualTimings, getPackagedCache, setManualTimings } from "../storage.js";
import { validateDate, validateHHmm, validateTimings } from "../validation.js";

const TABLE_FIELDS = ["Seher", "Imsak", "Gunes", "Ogle", "Ikindi", "Aksam", "Yatsi", "YatsiSonu"];

export async function saveManualDay({ city, date, timings, onConfirmOverwrite }) {
    if (!validateDate(date)) {
        return { saved: false, error: `Geçersiz tarih: ${date}` };
    }
    const check = validateTimings(timings);
    if (!check.valid) {
        return { saved: false, error: check.error };
    }

    const slug = getCitySlug(city);
    const monthKey = date.slice(0, 7);
    const storageSuffix = `suleymaniye:${slug}:${monthKey}`;
    const existingMonth = (await getManualTimings(storageSuffix)) || {};

    if (existingMonth[date]) {
        const confirmed = onConfirmOverwrite
            ? await onConfirmOverwrite(date)
            : typeof window !== "undefined" && typeof window.confirm === "function"
                ? window.confirm("Mevcut kayıt üzerine yazılacak, devam?")
                : false;
        if (!confirmed) {
            return { saved: false, cancelled: true };
        }
    }

    const nextMonth = { ...existingMonth, [date]: check.timings };
    await setManualTimings(storageSuffix, nextMonth);
    return { saved: true, key: `manual:${storageSuffix}`, timings: check.timings };
}

export async function renderMonthlyTable({ container, city, yearMonth }) {
    if (!container || !/^\d{4}-\d{2}$/.test(yearMonth)) return { dirtyDates: new Set() };

    const [y, m] = yearMonth.split("-").map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const slug = getCitySlug(city);

    const packaged = (await getPackagedCache(`${y}:${slug}`)) || {};
    const manual = (await getManualTimings(`suleymaniye:${slug}:${yearMonth}`)) || {};
    const dirtyDates = new Set();

    const rowsHtml = [];
    for (let d = 1; d <= daysInMonth; d++) {
        const dateKey = `${yearMonth}-${String(d).padStart(2, "0")}`;
        const manDay = manual[dateKey] || null;
        const pkgDay = packaged[dateKey] || null;

        const cellsHtml = TABLE_FIELDS.map((field) => {
            const manVal = manDay ? (manDay[field] ?? "") : "";
            const pkgVal = pkgDay ? (pkgDay[field] ?? pkgDay[field.toLowerCase()] ?? "") : "";
            const hasManual = Boolean(manDay && manVal !== "");
            const val = hasManual ? manVal : pkgVal;
            const cls = hasManual ? "cell-manual" : pkgVal ? "cell-packaged" : "cell-empty";
            return `<td><input type="text" class="table-time-input ${cls}" data-date="${dateKey}" data-field="${field}" value="${val}" placeholder="HH:mm"></td>`;
        }).join("");

        rowsHtml.push(`<tr><td>${dateKey}</td>${cellsHtml}</tr>`);
    }

    container.innerHTML = `
        <table class="manual-month-table">
            <thead>
                <tr><th>Tarih</th>${TABLE_FIELDS.map((f) => `<th>${f}</th>`).join("")}</tr>
            </thead>
            <tbody>${rowsHtml.join("")}</tbody>
        </table>
    `;

    container.querySelectorAll(".table-time-input").forEach((input) => {
        input.addEventListener("input", () => {
            dirtyDates.add(input.dataset.date);
            input.classList.remove("cell-packaged");
            input.classList.add("cell-manual");
        });
    });

    return { dirtyDates };
}

export async function saveModifiedTableRows({ container, city, yearMonth, dirtyDates }) {
    if (!container || !dirtyDates || dirtyDates.size === 0) {
        return { savedCount: 0, errors: [] };
    }
    const slug = getCitySlug(city);
    const storageSuffix = `suleymaniye:${slug}:${yearMonth}`;
    const existingMonth = (await getManualTimings(storageSuffix)) || {};
    const nextMonth = { ...existingMonth };
    const errors = [];
    let savedCount = 0;

    for (const dateKey of dirtyDates) {
        const inputs = container.querySelectorAll(`input[data-date="${dateKey}"]`);
        const raw = {};
        inputs.forEach((inp) => {
            raw[inp.dataset.field] = inp.value.trim();
        });
        const check = validateTimings(raw);
        if (!check.valid) {
            errors.push(`${dateKey}: ${check.error}`);
            continue;
        }
        nextMonth[dateKey] = check.timings;
        savedCount++;
    }

    if (savedCount > 0) {
        await setManualTimings(storageSuffix, nextMonth);
    }
    return { savedCount, errors };
}

export function initManualEntryController({ getActiveCity, onDataChanged }) {
    const toggleBtn = document.getElementById("manual-entry-btn");
    const panel = document.getElementById("manual-entry-section");
    const form = document.getElementById("manual-daily-form");
    const statusEl = document.getElementById("manual-entry-status");
    const cityInput = document.getElementById("manual-city");
    const dateInput = document.getElementById("manual-date");
    const monthInput = document.getElementById("manual-month-picker");
    const tableContainer = document.getElementById("manual-table-container");
    const saveTableBtn = document.getElementById("manual-table-save-btn");

    let currentDirtyDates = new Set();

    const refreshTable = async () => {
        if (!monthInput || !tableContainer) return;
        const ym = monthInput.value || formatDateForLookup(new Date()).slice(0, 7);
        monthInput.value = ym;
        const res = await renderMonthlyTable({
            container: tableContainer,
            city: getActiveCity(),
            yearMonth: ym,
        });
        currentDirtyDates = res.dirtyDates;
    };

    if (toggleBtn && panel) {
        toggleBtn.addEventListener("click", async () => {
            panel.hidden = !panel.hidden;
            if (!panel.hidden) {
                if (cityInput) cityInput.value = getActiveCity();
                await refreshTable();
            }
        });
    }

    if (monthInput) {
        monthInput.addEventListener("change", refreshTable);
    }

    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            const city = (cityInput?.value || getActiveCity()).trim();
            const date = (dateInput?.value || "").trim();
            const timings = {};
            TABLE_FIELDS.forEach((f) => {
                const el = document.getElementById(`manual-${f}`);
                if (el && el.value.trim()) timings[f] = el.value.trim();
            });

            const res = await saveManualDay({ city, date, timings });
            if (statusEl) {
                statusEl.textContent = res.saved
                    ? `${date} kaydedildi.`
                    : res.cancelled
                        ? "Kayıt iptal edildi."
                        : res.error || "Kayıt başarısız.";
            }
            if (res.saved) {
                await refreshTable();
                onDataChanged?.();
            }
        });
    }

    if (saveTableBtn) {
        saveTableBtn.addEventListener("click", async () => {
            const ym = monthInput?.value || formatDateForLookup(new Date()).slice(0, 7);
            const res = await saveModifiedTableRows({
                container: tableContainer,
                city: getActiveCity(),
                yearMonth: ym,
                dirtyDates: currentDirtyDates,
            });
            if (statusEl) {
                statusEl.textContent =
                    res.errors.length > 0
                        ? `Hatalar: ${res.errors.join("; ")}`
                        : `${res.savedCount} gün tablodan kaydedildi.`;
            }
            if (res.savedCount > 0) {
                currentDirtyDates.clear();
                await refreshTable();
                onDataChanged?.();
            }
        });
    }
}
