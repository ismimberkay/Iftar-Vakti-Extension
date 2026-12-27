export const ISTANBUL_TZ = "Europe/Istanbul";

const dtfParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ISTANBUL_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
});

export function nowInIstanbul(date = new Date()) {
    const parts = Object.fromEntries(
        dtfParts.formatToParts(date).map((p) => [p.type, p.value])
    );
    const hour = parts.hour === "24" ? 0 : Number(parts.hour);
    return {
        year: Number(parts.year),
        month: Number(parts.month),
        day: Number(parts.day),
        hour,
        minute: Number(parts.minute),
        second: Number(parts.second),
    };
}

export function formatDateForLookup(date = new Date()) {
    const { year, month, day } = nowInIstanbul(date);
    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseTimeToDate(timeStr, referenceDate = new Date()) {
    const clean = String(timeStr).replace(/\s*\(.*\)/, "").trim();
    const [hours, minutes] = clean.split(":").map(Number);
    const dateKey = formatDateForLookup(referenceDate);
    const hh = String(hours).padStart(2, "0");
    const mm = String(minutes).padStart(2, "0");
    // Türkiye sabit UTC+03:00 saat dilimindedir
    return new Date(`${dateKey}T${hh}:${mm}:00+03:00`);
}

export function isMidnightCrossed(prevDate, nextDate) {
    return formatDateForLookup(prevDate) !== formatDateForLookup(nextDate);
}

export function formatDisplayDate(date = new Date()) {
    return date.toLocaleDateString("tr-TR", {
        timeZone: ISTANBUL_TZ,
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    });
}

const HIJRI_MONTHS_TR = [
    "Muharrem",
    "Safer",
    "Rebiülevvel",
    "Rebiülahir",
    "Cemaziyelevvel",
    "Cemaziyelahir",
    "Recep",
    "Şaban",
    "Ramazan",
    "Şevval",
    "Zilkade",
    "Zilhicce",
];

const hijriDisplayFmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
    timeZone: ISTANBUL_TZ,
    day: "numeric",
    month: "numeric",
    year: "numeric",
});

function parseHijriKeyParts(hijriStr) {
    const [y, m, d] = String(hijriStr || "").split("-").map(Number);
    if (!y || !m || !d) return null;
    return { year: y, month: m, day: d };
}

function formatHijriFromParts(year, month, day) {
    const monthName = HIJRI_MONTHS_TR[month - 1] || "";
    if (!day || !monthName || !year) return "";
    return `${day} ${monthName} ${year}`;
}

function parseUtcDayMs(dateKey) {
    const [y, m, d] = String(dateKey).split("-").map(Number);
    if (!y || !m || !d) return NaN;
    return Date.UTC(y, m - 1, d);
}

function getUmalquraParts(date) {
    const parts = Object.fromEntries(
        hijriDisplayFmt.formatToParts(date).map((p) => [p.type, p.value])
    );
    return {
        year: Number(parts.year),
        month: Number(parts.month),
        day: Number(parts.day),
    };
}

export function formatHijriDate(date = new Date(), options = {}) {
    const todayKey = formatDateForLookup(date);

    // 1. Süleymaniye takvimi seçiliyse ve paket veride hicri karşılığı varsa doğrudan onu kullan
    if (options?.suleymaniyeHijri && options.suleymaniyeHijri[todayKey]) {
        const parsed = parseHijriKeyParts(options.suleymaniyeHijri[todayKey]);
        if (parsed) {
            return formatHijriFromParts(parsed.year, parsed.month, parsed.day);
        }
    }

    const base = getUmalquraParts(date);

    // 2. Diyanet özel günler tablosuyla başlık hicri tarihini hizala (±1 gün umalqura farkını giderir)
    const days = options?.specialDaysData?.days;
    if (days) {
        const exact = days[todayKey];
        const shiftedYear = getUmalquraParts(new Date(date.getTime() + 2 * 24 * 60 * 60 * 1000)).year;

        if (exact?.name === "Hicri Yılbaşı") {
            return formatHijriFromParts(shiftedYear, 1, 1);
        }
        if (exact?.name === "Aşure Günü") {
            return formatHijriFromParts(shiftedYear, 1, 10);
        }
        if (exact?.name === "Ramazan Bayramı 1. Gün") {
            return formatHijriFromParts(shiftedYear, 10, 1);
        }

        // Doğrulanmış Diyanet Ramazan başlangıçlarına göre gün hizalaması
        const todayMs = parseUtcDayMs(todayKey);
        const DAY_MS = 24 * 60 * 60 * 1000;
        const starts = Object.entries(days)
            .filter(([, v]) => v?.category === "ramazan-start" && !v.fallback)
            .map(([k]) => k);
        const bayram1s = Object.entries(days)
            .filter(([, v]) => v?.name === "Ramazan Bayramı 1. Gün")
            .map(([k]) => k);

        for (const startKey of starts) {
            const startMs = parseUtcDayMs(startKey);
            const diff = Math.round((todayMs - startMs) / DAY_MS);
            const endKey = bayram1s.find((bk) => {
                const len = Math.round((parseUtcDayMs(bk) - startMs) / DAY_MS);
                return len >= 28 && len <= 31;
            });
            const total = endKey ? Math.round((parseUtcDayMs(endKey) - startMs) / DAY_MS) : 30;

            if (diff >= 0 && diff < total) {
                return formatHijriFromParts(shiftedYear, 9, diff + 1);
            }
            if (diff === -1 && base.month === 9 && base.day === 1) {
                return formatHijriFromParts(base.year, 8, 30);
            }
        }
    }

    return formatHijriFromParts(base.year, base.month, base.day);
}
