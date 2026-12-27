import { getCitySlug } from "../cities.js";
import { formatDateForLookup } from "../date-time.js";
import {
    getManualTimings,
    getPackagedCache,
    setPackagedCache,
} from "../storage.js";

function normalizeSuleymaniyeDay(t) {
    if (!t) return null;
    return {
        Seher: t.Seher ?? t.seher,
        Imsak: t.Imsak ?? t.imsak,
        Sunrise: t.Sunrise ?? t.Gunes ?? t.sabah_sonu ?? t.gunes,
        Dhuhr: t.Dhuhr ?? t.Ogle ?? t.ogle,
        Asr: t.Asr ?? t.Ikindi ?? t.ikindi,
        Maghrib: t.Maghrib ?? t.Aksam ?? t.aksam,
        Isha: t.Isha ?? t.Yatsi ?? t.yatsi,
        IshaSonu: t.IshaSonu ?? t.YatsiSonu ?? t.yatsi_sonu,
        _source: "suleymaniye",
    };
}

export async function resolveTimings(city, date = new Date()) {
    const dateKey = formatDateForLookup(date);
    const year = dateKey.slice(0, 4);
    const slug = getCitySlug(city);

    // 1. Manuel kayıt kontrolü (günlük anahtar veya aylık manual:suleymaniye:{slug}:{YYYY-MM})
    const monthKey = dateKey.slice(0, 7);
    const manualMonth = await getManualTimings(`suleymaniye:${slug}:${monthKey}`);
    const manual =
        (manualMonth && manualMonth[dateKey]) ||
        (await getManualTimings(`${slug}:${dateKey}`)) ||
        (await getManualTimings(`suleymaniye:${slug}:${dateKey}`));
    if (manual) {
        return {
            timings: normalizeSuleymaniyeDay(manual),
            status: {
                source: "manual",
                label: "Manuel değer (paket üzerine)",
                fetchedAt: null,
                offline: false,
            },
        };
    }

    // 2. Paket önbellek kontrolü (ağ isteği yok)
    const cacheKey = `${year}:${slug}`;
    const cachedMonthMap = await getPackagedCache(cacheKey);
    if (cachedMonthMap && cachedMonthMap[dateKey]) {
        return {
            timings: normalizeSuleymaniyeDay(cachedMonthMap[dateKey]),
            status: {
                source: "packaged",
                label: "Paket veri",
                fetchedAt: null,
                offline: false,
            },
        };
    }

    // 3. Eklenti içi paket dosya (chrome.runtime.getURL), web önizlemede göreli yol
    const fileName = `data/suleymaniye/${year}/${slug}.json`;
    const hasExtensionRuntime =
        typeof globalThis.chrome !== "undefined" && typeof globalThis.chrome?.runtime?.getURL === "function";
    if (hasExtensionRuntime || typeof globalThis.location !== "undefined") {
        try {
            const url = hasExtensionRuntime ? globalThis.chrome.runtime.getURL(fileName) : `./${fileName}`;
            const res = await fetch(url);
            if (res.ok) {
                const data = await res.json();
                const daysMap = data?.days || data;
                if (daysMap && typeof daysMap === "object") {
                    await setPackagedCache(cacheKey, daysMap);
                    if (daysMap[dateKey]) {
                        return {
                            timings: normalizeSuleymaniyeDay(daysMap[dateKey]),
                            status: {
                                source: "packaged",
                                label: "Paket veri",
                                fetchedAt: null,
                                offline: false,
                            },
                        };
                    }
                }
            }
        } catch {
            // Paket dosya yoksa veya okunamazsa null döner
        }
    }

    return null;
}

export async function getSuleymaniyeYearDays(city, year) {
    const slug = getCitySlug(city);
    const cacheKey = `${year}:${slug}`;
    let daysMap = await getPackagedCache(cacheKey);

    if (!daysMap) {
        const fileName = `data/suleymaniye/${year}/${slug}.json`;
        const hasExtensionRuntime =
            typeof globalThis.chrome !== "undefined" && typeof globalThis.chrome?.runtime?.getURL === "function";
        if (hasExtensionRuntime || typeof globalThis.location !== "undefined") {
            try {
                const url = hasExtensionRuntime ? globalThis.chrome.runtime.getURL(fileName) : `./${fileName}`;
                const res = await fetch(url);
                if (res.ok) {
                    const data = await res.json();
                    daysMap = data?.days || data;
                    if (daysMap && typeof daysMap === "object") {
                        await setPackagedCache(cacheKey, daysMap);
                    }
                }
            } catch {
                daysMap = null;
            }
        }
    }

    if (!daysMap || typeof daysMap !== "object") return null;
    const normalized = {};
    for (const [dateKey, row] of Object.entries(daysMap)) {
        normalized[dateKey] = normalizeSuleymaniyeDay(row);
    }
    return normalized;
}
