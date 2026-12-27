let cachedVersesData = null;

function resolveAssetUrl(relPath) {
    if (typeof globalThis.chrome !== "undefined" && typeof globalThis.chrome?.runtime?.getURL === "function") {
        return globalThis.chrome.runtime.getURL(relPath);
    }
    return new URL(`../../${relPath}`, import.meta.url).href;
}

export async function loadVersesData() {
    if (cachedVersesData) return cachedVersesData;
    const res = await fetch(resolveAssetUrl("data/quran/tr-verses.json"));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    cachedVersesData = await res.json();
    return cachedVersesData;
}

function hashDateKey(dateKey) {
    let h = 2166136261;
    const str = String(dateKey);
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}

const TRANSLATOR_LABELS = {
    turkish_shaban: "Şaban Piriş",
    turkish_shahin: "Dr. Ali Özek ve heyeti",
    turkish_rwwad: "Rowwad Translation Center",
};

function formatAttribution(meta) {
    const source = meta?.source || "QuranEnc.com";
    const translator = TRANSLATOR_LABELS[meta?.key] || meta?.title || "Şaban Piriş";
    const version = meta?.version ? `v${meta.version}` : "";
    return [`Kaynak: ${source}`, translator, version].filter(Boolean).join(" · ");
}

export function pickDailyVerse(data, dateKey) {
    if (!data || !Array.isArray(data.verses) || data.verses.length === 0) return null;
    const idx = hashDateKey(dateKey) % data.verses.length;
    const [sura, aya, text] = data.verses[idx];
    const surahName = Array.isArray(data.surahs) ? data.surahs[sura - 1] || `Sure ${sura}` : `Sure ${sura}`;
    return {
        sura,
        aya,
        surahName,
        text,
        reference: `${surahName}, ${sura}:${aya}`,
        attribution: formatAttribution(data.meta),
    };
}

export function renderDailyVerse(container, verse, enabled) {
    if (!container) return;
    if (!enabled || !verse) {
        container.hidden = true;
        container.innerHTML = "";
        return;
    }
    container.hidden = false;
    container.innerHTML = "";

    const quote = document.createElement("p");
    quote.className = "daily-verse-text";
    quote.textContent = `“${verse.text}”`;

    const meta = document.createElement("div");
    meta.className = "daily-verse-meta";

    const ref = document.createElement("span");
    ref.className = "daily-verse-ref";
    ref.textContent = verse.reference;

    const attr = document.createElement("span");
    attr.className = "daily-verse-attr";
    attr.textContent = verse.attribution;

    meta.append(ref, attr);
    container.append(quote, meta);
}
