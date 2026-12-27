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

export function formatHijriDate(date = new Date()) {
    const parts = Object.fromEntries(
        hijriDisplayFmt.formatToParts(date).map((p) => [p.type, p.value])
    );
    const day = Number(parts.day);
    const monthIdx = Number(parts.month) - 1;
    const year = Number(parts.year);
    const monthName = HIJRI_MONTHS_TR[monthIdx] || "";
    if (!day || !monthName || !year) return "";
    return `${day} ${monthName} ${year}`;
}
