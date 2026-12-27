const memoryStore = new Map();
const WEB_STORAGE_PREFIX = "iftar-vakti:";

function hasChromeStorage() {
    return typeof globalThis.chrome !== "undefined" && Boolean(globalThis.chrome?.storage?.local);
}

function getWebStorage() {
    try {
        const storage = globalThis.localStorage;
        return storage && typeof storage.getItem === "function" && typeof storage.setItem === "function"
            ? storage
            : null;
    } catch {
        return null;
    }
}

export async function getItem(key) {
    if (hasChromeStorage()) {
        const res = await globalThis.chrome.storage.local.get(key);
        return res ? res[key] ?? null : null;
    }
    const webStorage = getWebStorage();
    if (webStorage) {
        try {
            const raw = webStorage.getItem(WEB_STORAGE_PREFIX + key);
            return raw === null ? null : JSON.parse(raw);
        } catch {
            return null;
        }
    }
    return memoryStore.has(key) ? memoryStore.get(key) : null;
}

export async function setItem(key, value) {
    if (hasChromeStorage()) {
        await globalThis.chrome.storage.local.set({ [key]: value });
        return;
    }
    const webStorage = getWebStorage();
    if (webStorage) {
        try {
            webStorage.setItem(WEB_STORAGE_PREFIX + key, JSON.stringify(value));
        } catch {
            memoryStore.set(key, value);
        }
        return;
    }
    memoryStore.set(key, value);
}

export async function removeItem(key) {
    if (hasChromeStorage()) {
        if (typeof globalThis.chrome.storage.local.remove === "function") {
            await globalThis.chrome.storage.local.remove(key);
        }
        return;
    }
    const webStorage = getWebStorage();
    if (webStorage) {
        try {
            webStorage.removeItem(WEB_STORAGE_PREFIX + key);
        } catch {
            memoryStore.delete(key);
        }
        return;
    }
    memoryStore.delete(key);
}

export function clearMemoryStorage() {
    memoryStore.clear();
    const webStorage = getWebStorage();
    if (webStorage) {
        try {
            const toRemove = [];
            for (let i = 0; i < webStorage.length; i += 1) {
                const k = webStorage.key(i);
                if (k && k.startsWith(WEB_STORAGE_PREFIX)) toRemove.push(k);
            }
            for (const k of toRemove) webStorage.removeItem(k);
        } catch {
            // ignore
        }
    }
}

export async function getAllStorageItems() {
    if (hasChromeStorage()) {
        return (await globalThis.chrome.storage.local.get(null)) || {};
    }
    const webStorage = getWebStorage();
    if (webStorage) {
        const out = {};
        try {
            for (let i = 0; i < webStorage.length; i += 1) {
                const storedKey = webStorage.key(i);
                if (!storedKey || !storedKey.startsWith(WEB_STORAGE_PREFIX)) continue;
                const raw = webStorage.getItem(storedKey);
                if (raw === null) continue;
                try {
                    out[storedKey.slice(WEB_STORAGE_PREFIX.length)] = JSON.parse(raw);
                } catch {
                    continue;
                }
            }
        } catch {
            return out;
        }
        return out;
    }
    return Object.fromEntries(memoryStore.entries());
}

export async function getItemsByPrefix(prefix) {
    const all = await getAllStorageItems();
    const out = {};
    for (const [k, v] of Object.entries(all)) {
        if (k.startsWith(prefix)) out[k] = v;
    }
    return out;
}

export async function clearPrayerCaches() {
    const all = await getAllStorageItems();
    const keys = Object.keys(all).filter(
        (k) => k.startsWith("prayer-cache:") || k.startsWith("packaged-cache:")
    );
    for (const k of keys) {
        await removeItem(k);
    }
}

export const DEFAULT_PREFERENCES = {
    city: "Adana",
    calendar: "diyanet",
    theme: "dark",
    features: {
        dailyVerse: true,
        specialDays: true,
        ramadanCounter: true,
        qibla: false,
        imsakiye: true,
        autoLocation: false,
    },
};

export function migratePreferences(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const rawFeatures = src.features && typeof src.features === "object" ? src.features : {};
    return {
        city: typeof src.city === "string" && src.city.trim() ? src.city : DEFAULT_PREFERENCES.city,
        calendar: src.calendar === "suleymaniye" || src.calendar === "diyanet" ? src.calendar : DEFAULT_PREFERENCES.calendar,
        theme: src.theme === "dark" || src.theme === "light" || src.theme === "system" ? src.theme : DEFAULT_PREFERENCES.theme,
        features: {
            dailyVerse: typeof rawFeatures.dailyVerse === "boolean" ? rawFeatures.dailyVerse : DEFAULT_PREFERENCES.features.dailyVerse,
            specialDays: typeof rawFeatures.specialDays === "boolean" ? rawFeatures.specialDays : DEFAULT_PREFERENCES.features.specialDays,
            ramadanCounter: typeof rawFeatures.ramadanCounter === "boolean" ? rawFeatures.ramadanCounter : DEFAULT_PREFERENCES.features.ramadanCounter,
            qibla: typeof rawFeatures.qibla === "boolean" ? rawFeatures.qibla : DEFAULT_PREFERENCES.features.qibla,
            imsakiye: typeof rawFeatures.imsakiye === "boolean" ? rawFeatures.imsakiye : DEFAULT_PREFERENCES.features.imsakiye,
            autoLocation: typeof rawFeatures.autoLocation === "boolean" ? rawFeatures.autoLocation : DEFAULT_PREFERENCES.features.autoLocation,
        },
    };
}

export async function getPreferences() {
    const raw = await getItem("preferences");
    return migratePreferences(raw);
}

export async function setPreferences(prefs) {
    const current = await getPreferences();
    const next = migratePreferences({
        ...current,
        ...(prefs || {}),
        features: {
            ...current.features,
            ...(prefs?.features || {}),
        },
    });
    await setItem("preferences", next);
    return next;
}

export async function getPrayerCache(cacheKey) {
    return getItem(`prayer-cache:${cacheKey}`);
}

export async function setPrayerCache(cacheKey, value) {
    await setItem(`prayer-cache:${cacheKey}`, value);
}

export async function getPackagedCache(cacheKey) {
    return getItem(`packaged-cache:${cacheKey}`);
}

export async function setPackagedCache(cacheKey, value) {
    await setItem(`packaged-cache:${cacheKey}`, value);
}

export async function getManualTimings(manualKey) {
    return getItem(`manual:${manualKey}`);
}

export async function setManualTimings(manualKey, value) {
    await setItem(`manual:${manualKey}`, value);
}
