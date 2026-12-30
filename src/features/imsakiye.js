import { getCitySlug } from "../cities.js";
import { ISTANBUL_TZ, formatDateForLookup } from "../date-time.js";
import { getDiyanetMonthDays } from "../providers/diyanet-provider.js";
import {
    getSuleymaniyeHijriForDate,
    getSuleymaniyeYearDays,
    normalizeSuleymaniyeDay,
} from "../providers/suleymaniye-provider.js";
import { getItemsByPrefix } from "../storage.js";
import { getRamadanDateRange } from "./ramadan-counter.js";
import { loadSpecialDaysData } from "./special-days.js";

function cleanTime(t) {
    return String(t || "").replace(/\s*\(.*\)/, "").trim() || "—";
}

function formatShortDate(dateKey) {
    const d = new Date(`${dateKey}T12:00:00+03:00`);
    return d.toLocaleDateString("tr-TR", {
        timeZone: ISTANBUL_TZ,
        day: "numeric",
        month: "short",
        weekday: "short",
    });
}

function getDistinctYearMonths(dateKeys) {
    const seen = new Set();
    const out = [];
    for (const k of dateKeys) {
        const ym = k.slice(0, 7);
        if (!seen.has(ym)) {
            seen.add(ym);
            out.push({ year: Number(ym.slice(0, 4)), month: Number(ym.slice(5, 7)) });
        }
    }
    return out;
}

export async function loadImsakiyeRows(calendar, city, now = new Date(), specialDaysData = null) {
    const todayKey = formatDateForLookup(now);
    const specialDays = specialDaysData || (await loadSpecialDaysData().catch(() => null));
    const suleymaniyeHijri =
        calendar === "suleymaniye" ? await getSuleymaniyeHijriForDate(city, now).catch(() => null) : null;
    const ramadanRange = getRamadanDateRange(now, specialDays, { suleymaniyeHijri });

    if (ramadanRange) {
        let daysMap = null;
        let usedSource = calendar;

        if (calendar === "suleymaniye") {
            const years = [...new Set(ramadanRange.keys.map((k) => k.slice(0, 4)))];
            const merged = {};
            for (const yr of years) {
                const yrDays = await getSuleymaniyeYearDays(city, yr);
                if (yrDays) Object.assign(merged, yrDays);
            }
            const prefix = `manual:suleymaniye:${getCitySlug(city)}:`;
            const manualItems = await getItemsByPrefix(prefix);
            for (const [storageKey, val] of Object.entries(manualItems)) {
                if (!val || typeof val !== "object") continue;
                const suffix = storageKey.slice(prefix.length);
                if (/^\d{4}-\d{2}-\d{2}$/.test(suffix)) {
                    merged[suffix] = normalizeSuleymaniyeDay(val);
                } else {
                    for (const [dateKey, row] of Object.entries(val)) {
                        if (row && typeof row === "object") {
                            merged[dateKey] = normalizeSuleymaniyeDay(row);
                        }
                    }
                }
            }
            if (ramadanRange.keys.some((k) => merged[k])) {
                daysMap = merged;
            }
        }

        if (!daysMap) {
            usedSource = "diyanet";
            const months = getDistinctYearMonths(ramadanRange.keys);
            const monthMaps = await Promise.all(
                months.map(({ year, month }) => getDiyanetMonthDays(city, year, month))
            );
            daysMap = Object.assign({}, ...monthMaps);
        }

        const keys = ramadanRange.keys.filter((k) => daysMap[k]);
        const rows = keys.map((dateKey) => ({
            dateKey,
            ramadanDay: ramadanRange.keys.indexOf(dateKey) + 1,
            timings: daysMap[dateKey],
            isToday: dateKey === todayKey,
            isPast: dateKey < todayKey,
        }));

        return {
            title: `${city} · Ramazan İmsakiyesi`,
            subtitle: usedSource === "suleymaniye" ? "Süleymaniye Vakfı" : "Diyanet İşleri Başkanlığı",
            isRamadan: true,
            rows,
        };
    }

    const year = Number(todayKey.slice(0, 4));
    const month = Number(todayKey.slice(5, 7));
    const monthDays = await getDiyanetMonthDays(city, year, month);
    const keys = Object.keys(monthDays).sort();
    const monthLabel = now.toLocaleDateString("tr-TR", {
        timeZone: ISTANBUL_TZ,
        month: "long",
        year: "numeric",
    });

    const rows = keys.map((dateKey) => ({
        dateKey,
        ramadanDay: null,
        timings: monthDays[dateKey],
        isToday: dateKey === todayKey,
        isPast: dateKey < todayKey,
    }));

    return {
        title: `${city} · ${monthLabel} İmsakiyesi`,
        subtitle: "Diyanet İşleri Başkanlığı",
        isRamadan: false,
        rows,
    };
}

export function initImsakiyeDrawer({ getActiveCity, getActiveCalendar }) {
    const openBtn = document.getElementById("imsakiye-btn");
    const backdrop = document.getElementById("imsakiye-backdrop");
    const closeBtn = document.getElementById("imsakiye-close-btn");
    const printBtn = document.getElementById("imsakiye-print-btn");
    const titleEl = document.getElementById("imsakiye-title");
    const subtitleEl = document.getElementById("imsakiye-subtitle");
    const bodyEl = document.getElementById("imsakiye-body");

    if (!openBtn || !backdrop || !bodyEl) return;

    const closeDrawer = () => {
        backdrop.hidden = true;
        openBtn.focus();
    };

    const openDrawer = async () => {
        backdrop.hidden = false;
        bodyEl.innerHTML = `<p class="imsakiye-status">Yükleniyor...</p>`;
        if (closeBtn) closeBtn.focus();

        try {
            const data = await loadImsakiyeRows(getActiveCalendar(), getActiveCity(), new Date());
            if (titleEl) titleEl.textContent = data.title;
            if (subtitleEl) subtitleEl.textContent = data.subtitle;

            if (!data.rows.length) {
                bodyEl.innerHTML = `<p class="imsakiye-status">Bu dönem için imsakiye verisi bulunamadı.</p>`;
                return;
            }

            const headCols = data.isRamadan
                ? "<th>Tarih</th><th>Gün</th><th>İmsak</th><th>Güneş</th><th>Öğle</th><th>İkindi</th><th>Akşam</th><th>Yatsı</th>"
                : "<th>Tarih</th><th>İmsak</th><th>Güneş</th><th>Öğle</th><th>İkindi</th><th>Akşam</th><th>Yatsı</th>";

            const rowsHtml = data.rows
                .map((row) => {
                    const cls = row.isToday ? "imsakiye-today" : row.isPast ? "imsakiye-past" : "";
                    const t = row.timings || {};
                    const dayCell = data.isRamadan ? `<td>${row.ramadanDay}.</td>` : "";
                    return `<tr class="${cls}">
                        <td>${formatShortDate(row.dateKey)}</td>
                        ${dayCell}
                        <td>${cleanTime(t.Imsak)}</td>
                        <td>${cleanTime(t.Sunrise)}</td>
                        <td>${cleanTime(t.Dhuhr)}</td>
                        <td>${cleanTime(t.Asr)}</td>
                        <td>${cleanTime(t.Maghrib)}</td>
                        <td>${cleanTime(t.Isha)}</td>
                    </tr>`;
                })
                .join("");

            bodyEl.innerHTML = `
                <table class="imsakiye-table">
                    <thead><tr>${headCols}</tr></thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            `;

            const todayRow = bodyEl.querySelector(".imsakiye-today");
            if (todayRow && typeof todayRow.scrollIntoView === "function") {
                todayRow.scrollIntoView({ block: "center" });
            }
        } catch (err) {
            bodyEl.innerHTML = "";
            const p = document.createElement("p");
            p.className = "imsakiye-status";
            p.textContent = `İmsakiye yüklenemedi: ${err?.message || "Bilinmeyen hata"}`;
            bodyEl.appendChild(p);
        }
    };

    openBtn.addEventListener("click", openDrawer);
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    if (printBtn) printBtn.addEventListener("click", () => window.print());

    backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeDrawer();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !backdrop.hidden) {
            closeDrawer();
        }
    });
}
