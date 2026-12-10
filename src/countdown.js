import { parseTimeToDate } from "./date-time.js";

function pad(n) {
    return String(n).padStart(2, "0");
}

export function formatCountdown(ms) {
    if (ms <= 0) return "00:00:00";
    const totalSeconds = Math.floor(ms / 1000);
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function getTarget(todayTimings, now = new Date(), calendar = "diyanet", tomorrowTimings = null) {
    if (!todayTimings) {
        throw new Error("Bugünün vakit verisi yüklenemedi.");
    }

    const nextDayTimings = tomorrowTimings || todayTimings;
    const tomorrowRef = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const isSuleymaniye = calendar === "suleymaniye" && Boolean(todayTimings.Seher);

    if (isSuleymaniye) {
        const seher = parseTimeToDate(todayTimings.Seher, now);
        const imsak = parseTimeToDate(todayTimings.Imsak, now);
        const maghrib = parseTimeToDate(todayTimings.Maghrib, now);

        if (now < seher) {
            return { target: seher, label: "SEHERE KALAN" };
        }
        if (now < imsak) {
            return { target: imsak, label: "IMSAK" };
        }
        if (now < maghrib) {
            return { target: maghrib, label: "IFTARA KALAN" };
        }

        const tomorrowSeherTime = nextDayTimings.Seher || nextDayTimings.Imsak;
        return {
            target: parseTimeToDate(tomorrowSeherTime, tomorrowRef),
            label: "SEHERE KALAN",
        };
    }

    const imsak = parseTimeToDate(todayTimings.Imsak, now);
    const maghrib = parseTimeToDate(todayTimings.Maghrib, now);

    if (now < imsak) {
        return { target: imsak, label: "SAHURA KALAN" };
    }
    if (now < maghrib) {
        return { target: maghrib, label: "IFTARA KALAN" };
    }

    return {
        target: parseTimeToDate(nextDayTimings.Imsak, tomorrowRef),
        label: "SAHURA KALAN",
    };
}
