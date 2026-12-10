import { CITIES, slugifyCity } from "../cities.js";
import { getCalendar, getCity, setCalendar, setCity } from "../state.js";
import { clearPrayerCaches, getItem, setItem, setPreferences } from "../storage.js";
import { initImportController } from "./import-controller.js";
import { initManualEntryController } from "./manual-entry-controller.js";

const SULEYMANIYE_INTRO_KEY = "notices:suleymaniyeIntroSeen";

export async function handleCalendarSelection(calendar, { showIntroModal } = {}) {
    setCalendar(calendar);
    await setPreferences({ city: getCity(), calendar });

    let modalOpened = false;
    if (calendar === "suleymaniye") {
        const seen = await getItem(SULEYMANIYE_INTRO_KEY);
        if (!seen) {
            modalOpened = true;
            if (typeof showIntroModal === "function") {
                showIntroModal();
            } else {
                const modal = document.getElementById("suleymaniye-intro-modal");
                if (modal) modal.hidden = false;
            }
        }
    }

    if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("settings-changed", { detail: { city: getCity(), calendar } }));
    }
    return { modalOpened };
}

export async function handleCitySelection(city) {
    setCity(city);
    await setPreferences({ city, calendar: getCalendar() });
    if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("settings-changed", { detail: { city, calendar: getCalendar() } }));
    }
}

export async function confirmSuleymaniyeIntro() {
    await setItem(SULEYMANIYE_INTRO_KEY, true);
    const modal = document.getElementById("suleymaniye-intro-modal");
    if (modal) modal.hidden = true;
}

export function initSettingsController() {
    const settingsBtn = document.getElementById("settings-btn");
    const overlay = document.getElementById("settings-overlay");
    const closeBtn = document.getElementById("settings-close-btn");
    const citySelect = document.getElementById("city");
    const calendarSelect = document.getElementById("calendar");
    const settingsCitySelect = document.getElementById("settings-city-select");
    const settingsCitySearch = document.getElementById("settings-city-search");
    const calendarRadios = document.querySelectorAll('input[name="settings-calendar"]');
    const introOkBtn = document.getElementById("suleymaniye-intro-ok");
    const cacheRefreshBtn = document.getElementById("cache-refresh-btn");
    const cacheClearBtn = document.getElementById("cache-clear-btn");

    const renderCityOptions = (filter = "") => {
        if (!settingsCitySelect) return;
        const q = slugifyCity(filter);
        const filtered = q ? CITIES.filter((c) => c.slug.includes(q)) : CITIES;
        settingsCitySelect.innerHTML = filtered
            .map((c) => `<option value="${c.name}">${c.name}</option>`)
            .join("");
        if (filtered.some((c) => c.name === getCity())) {
            settingsCitySelect.value = getCity();
        }
    };

    const syncControls = () => {
        if (citySelect) citySelect.value = getCity();
        if (calendarSelect) calendarSelect.value = getCalendar();
        if (settingsCitySelect) settingsCitySelect.value = getCity();
        calendarRadios.forEach((r) => {
            r.checked = r.value === getCalendar();
        });
    };

    renderCityOptions();
    syncControls();

    if (settingsBtn && overlay) {
        settingsBtn.addEventListener("click", () => {
            overlay.hidden = !overlay.hidden;
            if (!overlay.hidden) syncControls();
        });
    }

    if (closeBtn && overlay) {
        closeBtn.addEventListener("click", () => {
            overlay.hidden = true;
        });
    }

    if (settingsCitySearch) {
        settingsCitySearch.addEventListener("input", () => {
            renderCityOptions(settingsCitySearch.value);
        });
    }

    const onCityChange = async (newCity) => {
        await handleCitySelection(newCity);
        syncControls();
    };

    const onCalendarChange = async (newCal) => {
        await handleCalendarSelection(newCal);
        syncControls();
    };

    if (citySelect) {
        citySelect.addEventListener("change", () => onCityChange(citySelect.value));
    }
    if (settingsCitySelect) {
        settingsCitySelect.addEventListener("change", () => onCityChange(settingsCitySelect.value));
    }
    if (calendarSelect) {
        calendarSelect.addEventListener("change", () => onCalendarChange(calendarSelect.value));
    }
    calendarRadios.forEach((radio) => {
        radio.addEventListener("change", () => {
            if (radio.checked) onCalendarChange(radio.value);
        });
    });

    if (introOkBtn) {
        introOkBtn.addEventListener("click", confirmSuleymaniyeIntro);
    }

    if (cacheRefreshBtn) {
        cacheRefreshBtn.addEventListener("click", async () => {
            await clearPrayerCaches();
            window.dispatchEvent(new CustomEvent("settings-changed", { detail: { refresh: true } }));
        });
    }

    if (cacheClearBtn) {
        cacheClearBtn.addEventListener("click", async () => {
            await clearPrayerCaches();
            window.dispatchEvent(new CustomEvent("settings-changed", { detail: { cleared: true } }));
        });
    }

    const notifyChange = () => {
        window.dispatchEvent(new CustomEvent("settings-changed", { detail: { city: getCity(), calendar: getCalendar() } }));
    };

    initManualEntryController({ getActiveCity: getCity, onDataChanged: notifyChange });
    initImportController({ getActiveCity: getCity, onDataChanged: notifyChange });
}
