import { renderFestiveBackground } from "./festive-bg.js";

let cachedSpecialDays = null;

const ARABIC_LINES = {
    ramazan: "رمضان كريم",
    "ramazan-start": "رمضان كريم",
    kandil: "مبارك",
    kadir: "ليلة القدر",
    bayram: "عيد مبارك",
};

function resolveAssetUrl(relPath) {
    if (typeof globalThis.chrome !== "undefined" && typeof globalThis.chrome?.runtime?.getURL === "function") {
        return globalThis.chrome.runtime.getURL(relPath);
    }
    return new URL(`../../${relPath}`, import.meta.url).href;
}

export async function loadSpecialDaysData() {
    if (cachedSpecialDays) return cachedSpecialDays;
    const res = await fetch(resolveAssetUrl("data/special-days.json"));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    cachedSpecialDays = await res.json();
    return cachedSpecialDays;
}

export function getSpecialDay(dateKey, data) {
    if (!dateKey || !data?.days) return null;
    return data.days[dateKey] || null;
}

export function resolveVisualCategory(specialDay, isRamadan = false) {
    if (specialDay?.category) {
        return specialDay.category === "hijri" ? "kandil" : specialDay.category;
    }
    return isRamadan ? "ramazan" : null;
}

export function applySpecialDay(bannerEl, specialDay, enabled, options = {}) {
    const { isRamadan = false, dateKey = "", festiveBgEl = null } = options;
    const category = enabled ? resolveVisualCategory(specialDay, isRamadan) : null;

    if (typeof document !== "undefined") {
        if (category) {
            document.body.dataset.specialCategory = category;
        } else {
            delete document.body.dataset.specialCategory;
        }
    }

    if (festiveBgEl) {
        renderFestiveBackground(festiveBgEl, category, dateKey);
    }

    if (!bannerEl) return;
    if (!category) {
        bannerEl.hidden = true;
        bannerEl.innerHTML = "";
        return;
    }

    const arabic = ARABIC_LINES[category] || "";
    const title = specialDay ? (specialDay.greeting || specialDay.name) : "Hayırlı Ramazanlar";

    bannerEl.hidden = false;
    bannerEl.innerHTML = "";

    if (arabic) {
        const arEl = document.createElement("span");
        arEl.className = "special-day-arabic";
        arEl.setAttribute("dir", "rtl");
        arEl.setAttribute("lang", "ar");
        arEl.textContent = arabic;
        bannerEl.appendChild(arEl);
    }

    const titleEl = document.createElement("span");
    titleEl.className = "special-day-title";
    titleEl.textContent = title;
    bannerEl.appendChild(titleEl);

    const divider = document.createElement("div");
    divider.className = "special-day-divider";
    divider.setAttribute("aria-hidden", "true");
    divider.innerHTML = `<svg viewBox="0 0 32 32"><use href="#icon-star8"/></svg>`;
    bannerEl.appendChild(divider);
}
