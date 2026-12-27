export const THEME_MIRROR_KEY = "iftar-vakti:theme";
export const VALID_THEMES = ["dark", "light", "system"];

let mediaQuery = null;
let currentPref = "dark";

export function resolveTheme(pref = "dark") {
    if (pref === "light") return "light";
    if (pref === "system") {
        if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
            return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
        }
        return "dark";
    }
    return "dark";
}

function mirrorThemeToLocalStorage(pref) {
    try {
        if (typeof globalThis.localStorage !== "undefined") {
            globalThis.localStorage.setItem(THEME_MIRROR_KEY, pref);
        }
    } catch {
        // Ignore storage errors
    }
}

function handleSystemChange() {
    if (currentPref === "system" && typeof document !== "undefined") {
        document.documentElement.dataset.theme = resolveTheme("system");
    }
}

export function applyTheme(pref = "dark") {
    const normalized = VALID_THEMES.includes(pref) ? pref : "dark";
    currentPref = normalized;
    mirrorThemeToLocalStorage(normalized);

    if (typeof document !== "undefined") {
        document.documentElement.dataset.theme = resolveTheme(normalized);
    }

    if (typeof window !== "undefined" && typeof window.matchMedia === "function" && !mediaQuery) {
        mediaQuery = window.matchMedia("(prefers-color-scheme: light)");
        if (typeof mediaQuery.addEventListener === "function") {
            mediaQuery.addEventListener("change", handleSystemChange);
        }
    }
}
