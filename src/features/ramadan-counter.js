import { ISTANBUL_TZ, formatDateForLookup } from "../date-time.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const hijriNumericFmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
    timeZone: ISTANBUL_TZ,
    year: "numeric",
    month: "numeric",
    day: "numeric",
});

function parseUtcDayMs(dateKey) {
    const [y, m, d] = String(dateKey).split("-").map(Number);
    if (!y || !m || !d) return NaN;
    return Date.UTC(y, m - 1, d);
}

function addDaysToKey(dateKey, offsetDays) {
    const ms = parseUtcDayMs(dateKey) + offsetDays * DAY_MS;
    const d = new Date(ms);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function diffDaysKeys(startKey, endKey) {
    return Math.round((parseUtcDayMs(endKey) - parseUtcDayMs(startKey)) / DAY_MS);
}

function buildDateKeys(startKey, totalDays) {
    const keys = [];
    for (let i = 0; i < totalDays; i++) {
        keys.push(addDaysToKey(startKey, i));
    }
    return keys;
}

export function getHijriParts(date = new Date()) {
    const parts = Object.fromEntries(
        hijriNumericFmt.formatToParts(date).map((p) => [p.type, p.value])
    );
    return {
        year: Number(parts.year),
        month: Number(parts.month),
        day: Number(parts.day),
    };
}

export function formatRamadanText(day, remaining) {
    if (remaining <= 0) {
        return "Ramazan'ın son günü";
    }
    return `Ramazan'ın ${day}. günü · ${remaining} gün kaldı`;
}

export function getVerifiedRamadanPeriods(specialDaysData) {
    if (!specialDaysData?.days) return [];
    const entries = Object.entries(specialDaysData.days);
    const starts = entries
        .filter(([, v]) => v?.category === "ramazan-start" && !v.fallback)
        .map(([k]) => k)
        .sort();
    const bayramDay1s = entries
        .filter(([, v]) => v?.name === "Ramazan Bayramı 1. Gün")
        .map(([k]) => k)
        .sort();

    const periods = [];
    for (const startKey of starts) {
        const endExclusiveKey = bayramDay1s.find((bk) => {
            const diff = diffDaysKeys(startKey, bk);
            return diff >= 28 && diff <= 31;
        });
        if (endExclusiveKey) {
            periods.push({
                startKey,
                endExclusiveKey,
                total: diffDaysKeys(startKey, endExclusiveKey),
            });
        }
    }
    return periods;
}

export function getRamadanInfo(date = new Date(), specialDaysData = null) {
    const todayKey = formatDateForLookup(date);

    if (specialDaysData?.days) {
        const periods = getVerifiedRamadanPeriods(specialDaysData);
        for (const period of periods) {
            if (todayKey >= period.startKey && todayKey < period.endExclusiveKey) {
                const day = diffDaysKeys(period.startKey, todayKey) + 1;
                const remaining = period.total - day;
                return {
                    isRamadan: true,
                    day,
                    total: period.total,
                    remaining,
                    startKey: period.startKey,
                    endExclusiveKey: period.endExclusiveKey,
                    keys: buildDateKeys(period.startKey, period.total),
                    text: formatRamadanText(day, remaining),
                };
            }
        }

        // If today is within ±3 days of a verified Diyanet Ramadan boundary, trust Diyanet (outside Ramadan)
        for (const period of periods) {
            const nearStart = Math.abs(diffDaysKeys(period.startKey, todayKey)) <= 3;
            const nearEnd = Math.abs(diffDaysKeys(period.endExclusiveKey, todayKey)) <= 3;
            if (nearStart || nearEnd) {
                return null;
            }
        }
    }

    // Fallback to Intl islamic-umalqura for fallback entries or years outside bundled special-days
    const { month, day } = getHijriParts(date);
    if (month !== 9) return null;

    const probe = new Date(date.getTime() + (30 - day) * DAY_MS);
    const probeParts = getHijriParts(probe);
    const total = probeParts.month === 9 && probeParts.day === 30 ? 30 : 29;
    const clampedDay = Math.min(day, total);
    const remaining = Math.max(0, total - clampedDay);
    const startKey = addDaysToKey(todayKey, -(clampedDay - 1));
    const endExclusiveKey = addDaysToKey(startKey, total);

    return {
        isRamadan: true,
        day: clampedDay,
        total,
        remaining,
        startKey,
        endExclusiveKey,
        keys: buildDateKeys(startKey, total),
        text: formatRamadanText(clampedDay, remaining),
    };
}

export function getRamadanDateRange(date = new Date(), specialDaysData = null) {
    const info = getRamadanInfo(date, specialDaysData);
    if (!info) return null;
    return {
        startKey: info.startKey,
        endKey: info.keys[info.keys.length - 1],
        endExclusiveKey: info.endExclusiveKey,
        keys: info.keys,
        total: info.total,
    };
}
