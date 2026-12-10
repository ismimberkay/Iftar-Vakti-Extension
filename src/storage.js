const memoryStore = new Map();

function hasChromeStorage() {
    return typeof globalThis.chrome !== "undefined" && Boolean(globalThis.chrome?.storage?.local);
}

export async function getItem(key) {
    if (hasChromeStorage()) {
        const res = await globalThis.chrome.storage.local.get(key);
        return res ? res[key] ?? null : null;
    }
    return memoryStore.has(key) ? memoryStore.get(key) : null;
}

export async function setItem(key, value) {
    if (hasChromeStorage()) {
        await globalThis.chrome.storage.local.set({ [key]: value });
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
    memoryStore.delete(key);
}

export function clearMemoryStorage() {
    memoryStore.clear();
}

export async function getAllStorageItems() {
    if (hasChromeStorage()) {
        return (await globalThis.chrome.storage.local.get(null)) || {};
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

export async function getPreferences() {
    return (await getItem("preferences")) || {};
}

export async function setPreferences(prefs) {
    await setItem("preferences", prefs);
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
