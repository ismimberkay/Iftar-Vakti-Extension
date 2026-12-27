import { parseTimeToDate } from "../date-time.js";

const NORMAL_COLOR = "#1e3a5f";
const URGENT_COLOR = "#d97706";
const URGENT_THRESHOLD_MS = 15 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function getNextIftarTarget(todayTimings, tomorrowTimings = null, now = new Date()) {
    if (!todayTimings?.Maghrib) return null;
    const todayIftar = parseTimeToDate(todayTimings.Maghrib, now);
    if (now < todayIftar) {
        return todayIftar;
    }
    if (!tomorrowTimings?.Maghrib) return null;
    const tomorrowRef = new Date(now.getTime() + DAY_MS);
    return parseTimeToDate(tomorrowTimings.Maghrib, tomorrowRef);
}

export function formatBadgeState(remainingMs) {
    if (typeof remainingMs !== "number" || !Number.isFinite(remainingMs) || remainingMs <= 0) {
        return {
            text: "",
            title: "İftar Vakti",
            color: NORMAL_COLOR,
            urgent: false,
        };
    }

    const totalMinutes = Math.floor(remainingMs / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const urgent = remainingMs <= URGENT_THRESHOLD_MS;
    const color = urgent ? URGENT_COLOR : NORMAL_COLOR;

    if (hours >= 1) {
        const title = mins > 0
            ? `İftara ${hours} saat ${mins} dakika`
            : `İftara ${hours} saat`;
        return {
            text: `${hours}s`,
            title,
            color,
            urgent,
        };
    }

    if (totalMinutes <= 0) {
        return {
            text: "<1",
            title: "İftara 1 dakikadan az",
            color,
            urgent: true,
        };
    }

    return {
        text: String(totalMinutes),
        title: `İftara ${totalMinutes} dakika`,
        color,
        urgent,
    };
}

export function getNextRamadanStartKey(todayKey, specialDaysData) {
    if (!todayKey || !specialDaysData?.days) return null;
    const futureStarts = Object.entries(specialDaysData.days)
        .filter(([dateKey, entry]) => entry?.category === "ramazan-start" && dateKey > todayKey)
        .map(([dateKey]) => dateKey)
        .sort();
    return futureStarts[0] || null;
}

function parseUtcDayMs(dateKey) {
    const [y, m, d] = String(dateKey).split("-").map(Number);
    if (!y || !m || !d) return NaN;
    return Date.UTC(y, m - 1, d);
}

export function formatDaysUntilRamadanBadge(todayKey, nextStartKey) {
    if (!todayKey || !nextStartKey) {
        return { text: "", title: "İftar Vakti", color: NORMAL_COLOR, urgent: false };
    }
    const diffDays = Math.round((parseUtcDayMs(nextStartKey) - parseUtcDayMs(todayKey)) / DAY_MS);
    if (!Number.isFinite(diffDays) || diffDays <= 0) {
        return { text: "", title: "İftar Vakti", color: NORMAL_COLOR, urgent: false };
    }
    return {
        text: `${diffDays}g`,
        title: `Ramazan'a ${diffDays} gün`,
        color: NORMAL_COLOR,
        urgent: false,
    };
}
