import { getCitySlug } from "../cities.js";
import { formatDateForLookup } from "../date-time.js";
import { getPrayerCache, setPrayerCache } from "../storage.js";

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

function stripTz(val) {
    return String(val || "").replace(/\s*\(.*\)/, "").trim();
}

function isValidTime(value) {
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function mapAladhanDays(apiPayload) {
    if (!apiPayload || !Array.isArray(apiPayload.data) || apiPayload.data.length === 0) {
        throw new Error("Geçersiz Diyanet API yanıtı.");
    }
    const days = {};
    for (const entry of apiPayload.data) {
        const greg = entry?.date?.gregorian?.date; // DD-MM-YYYY
        const t = entry?.timings;
        if (!greg || !t) continue;
        const [dd, mm, yyyy] = greg.split("-");
        if (!dd || !mm || !yyyy) continue;
        const key = `${yyyy}-${mm}-${dd}`;
        const timings = {
            Imsak: stripTz(t.Fajr || t.Imsak),
            Sunrise: stripTz(t.Sunrise),
            Dhuhr: stripTz(t.Dhuhr),
            Asr: stripTz(t.Asr),
            Maghrib: stripTz(t.Maghrib),
            Isha: stripTz(t.Isha),
        };
        if (!Object.values(timings).every(isValidTime)) continue;
        days[key] = { ...timings, _source: "diyanet" };
    }
    if (Object.keys(days).length === 0) {
        throw new Error("Diyanet API yanıtında geçerli gün bulunamadı.");
    }
    return days;
}

async function fetchAndCache(city, year, month, cacheKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
        const url = `https://api.aladhan.com/v1/calendarByCity/${year}/${month}?city=${encodeURIComponent(city)}&country=Turkey&method=13`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }
        const json = await res.json();
        const days = mapAladhanDays(json);
        const fetchedAt = Date.now();
        await setPrayerCache(cacheKey, { days, fetchedAt });
        return { days, fetchedAt };
    } finally {
        clearTimeout(timer);
    }
}

export async function resolveTimings(city, date = new Date(), options = {}) {
    const dateKey = formatDateForLookup(date);
    const year = Number(dateKey.slice(0, 4));
    const month = Number(dateKey.slice(5, 7));
    const slug = getCitySlug(city);
    const cacheKey = `${year}-${String(month).padStart(2, "0")}:${slug}`;
    const nowMs = options.nowMs ?? Date.now();

    const cached = await getPrayerCache(cacheKey);
    const cachedDay = cached?.days?.[dateKey] || null;

    if (cachedDay) {
        const age = nowMs - (cached.fetchedAt || 0);
        if (age < CACHE_TTL_MS) {
            return {
                timings: cachedDay,
                status: {
                    source: "diyanet-cache",
                    label: "Diyanet yöntemi · Önbellek",
                    fetchedAt: cached.fetchedAt,
                    offline: false,
                },
            };
        }

        // Bayat (stale) önbellek: önce hemen çiz, sonra arka planda yenile
        const staleResult = {
            timings: cachedDay,
            status: {
                source: "diyanet-offline",
                label: "Diyanet yöntemi · Çevrimdışı önbellek",
                fetchedAt: cached.fetchedAt,
                offline: true,
            },
        };
        if (options.offlineOnly) {
            return staleResult;
        }

        if (typeof options.onImmediate === "function") {
            options.onImmediate(staleResult);
        }

        try {
            const fresh = await fetchAndCache(city, year, month, cacheKey);
            if (fresh.days[dateKey]) {
                return {
                    timings: fresh.days[dateKey],
                    status: {
                        source: "diyanet-api",
                        label: "Diyanet yöntemi · Canlı veri",
                        fetchedAt: fresh.fetchedAt,
                        offline: false,
                    },
                };
            }
        } catch {
            // Ağ hatası veya bozuk JSON: eski önbellek korunur
        }
        return staleResult;
    }

    if (options.offlineOnly) {
        return null;
    }

    const fresh = await fetchAndCache(city, year, month, cacheKey);
    if (!fresh.days[dateKey]) {
        throw new Error(`${city} için ${dateKey} tarihli Diyanet verisi bulunamadı.`);
    }
    return {
        timings: fresh.days[dateKey],
        status: {
            source: "diyanet-api",
            label: "Diyanet yöntemi · Canlı veri",
            fetchedAt: fresh.fetchedAt,
            offline: false,
        },
    };
}

export async function getDiyanetMonthDays(city, year, month) {
    const slug = getCitySlug(city);
    const cacheKey = `${year}-${String(month).padStart(2, "0")}:${slug}`;
    const cached = await getPrayerCache(cacheKey);
    if (cached?.days && Date.now() - (cached.fetchedAt || 0) < CACHE_TTL_MS) {
        return cached.days;
    }
    try {
        const fresh = await fetchAndCache(city, year, month, cacheKey);
        return fresh.days;
    } catch (err) {
        if (cached?.days) return cached.days;
        throw err;
    }
}
