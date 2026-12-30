import {
    formatBadgeState,
    formatDaysUntilRamadanBadge,
    getNextIftarTarget,
    getNextRamadanStartKey,
} from "./badge.js";
import { formatDateForLookup } from "../date-time.js";
import { getRamadanInfo } from "../features/ramadan-counter.js";
import { loadSpecialDaysData } from "../features/special-days.js";
import { resolveTimings } from "../providers/index.js";
import { getSuleymaniyeHijriForDate } from "../providers/suleymaniye-provider.js";
import { getPreferences } from "../storage.js";

const ALARM_NAME = "iftar-badge-refresh";

async function clearBadge() {
    if (!globalThis.chrome?.action) return;
    await globalThis.chrome.action.setBadgeText({ text: "" });
    await globalThis.chrome.action.setTitle({ title: "Hilal" });
}

async function applyBadge(badge) {
    if (!globalThis.chrome?.action) return;
    if (!badge?.text) {
        await clearBadge();
        return;
    }
    await globalThis.chrome.action.setBadgeText({ text: badge.text });
    await globalThis.chrome.action.setBadgeBackgroundColor({ color: badge.color });
    if (typeof globalThis.chrome.action.setBadgeTextColor === "function") {
        await globalThis.chrome.action.setBadgeTextColor({ color: "#ffffff" });
    }
    await globalThis.chrome.action.setTitle({ title: badge.title });
}

async function updateBadge() {
    if (!globalThis.chrome?.action) return;
    try {
        const now = new Date();
        const todayKey = formatDateForLookup(now);
        const prefs = await getPreferences();
        const city = prefs.city || "Adana";
        const calendar = prefs.calendar || "diyanet";

        const [specialDays, suleymaniyeHijri] = await Promise.all([
            loadSpecialDaysData().catch(() => null),
            calendar === "suleymaniye" ? getSuleymaniyeHijriForDate(city, now).catch(() => null) : null,
        ]);

        const ramadan = getRamadanInfo(now, specialDays, { suleymaniyeHijri });
        if (!ramadan) {
            let nextStartKey = null;
            if (suleymaniyeHijri) {
                nextStartKey =
                    Object.entries(suleymaniyeHijri)
                        .filter(([k, v]) => k > todayKey && String(v).endsWith("-09-01"))
                        .map(([k]) => k)
                        .sort()[0] || null;
            }
            if (!nextStartKey) {
                nextStartKey = getNextRamadanStartKey(todayKey, specialDays);
            }
            if (!nextStartKey) {
                await clearBadge();
                return;
            }
            await applyBadge(formatDaysUntilRamadanBadge(todayKey, nextStartKey));
            return;
        }

        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

        const [todayRes, tomorrowRes] = await Promise.all([
            resolveTimings(calendar, city, now, { offlineOnly: true }).catch(() => null),
            resolveTimings(calendar, city, tomorrow, { offlineOnly: true }).catch(() => null),
        ]);

        if (!todayRes?.timings) {
            await clearBadge();
            return;
        }

        const target = getNextIftarTarget(todayRes.timings, tomorrowRes?.timings || null, now);
        if (!target) {
            await clearBadge();
            return;
        }

        await applyBadge(formatBadgeState(target.getTime() - now.getTime()));
    } catch {
        await clearBadge();
    }
}

function ensureAlarm() {
    if (!globalThis.chrome?.alarms) return;
    globalThis.chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
}

if (globalThis.chrome?.runtime?.onInstalled) {
    globalThis.chrome.runtime.onInstalled.addListener(() => {
        ensureAlarm();
        updateBadge();
    });
}

if (globalThis.chrome?.runtime?.onStartup) {
    globalThis.chrome.runtime.onStartup.addListener(() => {
        ensureAlarm();
        updateBadge();
    });
}

if (globalThis.chrome?.alarms?.onAlarm) {
    globalThis.chrome.alarms.onAlarm.addListener((alarm) => {
        if (alarm.name === ALARM_NAME) {
            updateBadge();
        }
    });
}

if (globalThis.chrome?.storage?.onChanged) {
    globalThis.chrome.storage.onChanged.addListener((changes) => {
        if (!changes || typeof changes !== "object") return;
        const relevant = Object.keys(changes).some(
            (key) => key === "preferences" || key.startsWith("manual:") || key.startsWith("prayer-cache:")
        );
        if (relevant) {
            updateBadge();
        }
    });
}

if (globalThis.chrome?.action?.onClicked) {
    globalThis.chrome.action.onClicked.addListener(() => {
        if (globalThis.chrome?.tabs?.create) {
            globalThis.chrome.tabs.create({ url: globalThis.chrome.runtime.getURL("index.html") });
        }
    });
}
