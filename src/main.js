import { CITIES } from "./cities.js";
import { formatCountdown, getTarget } from "./countdown.js";
import { formatDateForLookup, formatDisplayDate, formatHijriDate, isMidnightCrossed } from "./date-time.js";
import { loadVersesData, pickDailyVerse, renderDailyVerse } from "./features/daily-verse.js";
import { initImsakiyeDrawer } from "./features/imsakiye.js";
import { detectCityFromGeolocation } from "./features/location.js";
import { renderQibla } from "./features/qibla.js";
import { getRamadanInfo } from "./features/ramadan-counter.js";
import { applySpecialDay, getSpecialDay, loadSpecialDaysData } from "./features/special-days.js";
import { renderPrayerTimes } from "./prayer-renderer.js";
import { resolveTimings } from "./providers/index.js";
import { getSuleymaniyeHijriForDate } from "./providers/suleymaniye-provider.js";
import { handleCitySelection, initSettingsController } from "./settings/settings-controller.js";
import {
    getCalendar,
    getCity,
    getFeatures,
    getLastDateKey,
    getTodayTimings,
    getTomorrowTimings,
    setCalendar,
    setCity,
    setFeatures,
    setLastDateKey,
    setSourceStatus,
    setTheme,
    setTodayTimings,
    setTomorrowTimings,
} from "./state.js";
import { getPreferences } from "./storage.js";
import { applyTheme } from "./theme.js";

(() => {
    "use strict";

    const countdownEl = document.getElementById("countdown");
    const labelEl = document.getElementById("label");
    const dateInfoEl = document.getElementById("date-info");
    const errorEl = document.getElementById("error");
    const errorMsgEl = document.getElementById("error-message");
    const retryBtn = document.getElementById("retry-btn");
    const citySelect = document.getElementById("city");
    const calendarSelect = document.getElementById("calendar");
    const countdownContainer = document.querySelector(".countdown-container");
    const prayerTimesEl = document.getElementById("prayer-times");
    const calendarDescEl = document.getElementById("calendar-description");
    const sourceStatusEl = document.getElementById("source-status");
    const specialDayBannerEl = document.getElementById("special-day-banner");
    const festiveBgEl = document.getElementById("festive-bg");
    const ramadanCounterEl = document.getElementById("ramadan-counter");
    const qiblaEl = document.getElementById("qibla-info");
    const imsakiyeBtn = document.getElementById("imsakiye-btn");
    const dailyVerseEl = document.getElementById("daily-verse");
    const utilityBarEl = document.getElementById("utility-bar");

    let tickInterval = null;
    let lastTickDate = new Date();
    let lastActiveLabel = "";
    let cachedVerses = null;
    let cachedSpecialDays = null;
    let initSeq = 0;

    function populateCities() {
        if (!citySelect) return;
        citySelect.innerHTML = CITIES.map(
            (c) => `<option value="${c.name}">${c.name}</option>`
        ).join("");
        citySelect.value = getCity();
    }

    function showError(message) {
        if (countdownContainer) countdownContainer.style.display = "none";
        if (errorEl) errorEl.style.display = "block";
        if (errorMsgEl) errorMsgEl.textContent = message || "Namaz vakitleri yüklenirken bir hata oluştu.";
        document.body.classList.remove("loading");
    }

    function showCountdown() {
        if (errorEl) errorEl.style.display = "none";
        if (countdownContainer) countdownContainer.style.display = "block";
        document.body.classList.remove("loading");
    }

    function updateCalendarDescription(status) {
        if (calendarDescEl) {
            calendarDescEl.textContent =
                getCalendar() === "suleymaniye"
                    ? "Süleymaniye Vakfı · Fecr-i Kâzib (Sahur) & İmsak"
                    : "Diyanet İşleri Başkanlığı · Türkiye Takvimi";
        }
        if (sourceStatusEl && status) {
            sourceStatusEl.textContent = status.label || "";
        }
    }

    function updateDateLine(now, suleymaniyeHijri = null) {
        if (!dateInfoEl) return;
        const greg = formatDisplayDate(now);
        const hijri = formatHijriDate(now, {
            suleymaniyeHijri,
            specialDaysData: cachedSpecialDays,
        });
        dateInfoEl.textContent = hijri ? `${greg} · ${hijri}` : greg;
    }

    async function renderOptionalFeatures(now = new Date()) {
        const features = getFeatures();
        const dateKey = formatDateForLookup(now);

        if (!cachedSpecialDays) {
            cachedSpecialDays = await loadSpecialDaysData().catch(() => null);
        }

        const suleymaniyeHijri =
            getCalendar() === "suleymaniye"
                ? await getSuleymaniyeHijriForDate(getCity(), now).catch(() => null)
                : null;

        updateDateLine(now, suleymaniyeHijri);

        const ramadanInfo = getRamadanInfo(now, cachedSpecialDays, { suleymaniyeHijri });

        // Special days & Ramadan festive background
        const specialDay = cachedSpecialDays ? getSpecialDay(dateKey, cachedSpecialDays) : null;
        applySpecialDay(specialDayBannerEl, specialDay, features.specialDays, {
            isRamadan: Boolean(ramadanInfo),
            dateKey,
            festiveBgEl,
        });

        // Ramadan counter (single source of truth: special-days.json -> umalqura fallback)
        if (ramadanCounterEl) {
            if (features.ramadanCounter && ramadanInfo) {
                ramadanCounterEl.hidden = false;
                ramadanCounterEl.textContent = ramadanInfo.text;
            } else {
                ramadanCounterEl.hidden = true;
                ramadanCounterEl.textContent = "";
            }
        }

        // Qibla & Imsakiye button
        renderQibla(qiblaEl, getCity(), features.qibla);
        if (imsakiyeBtn) {
            imsakiyeBtn.hidden = !features.imsakiye;
        }
        if (utilityBarEl) {
            utilityBarEl.hidden = !features.qibla && !features.imsakiye;
        }

        // Daily verse
        if (features.dailyVerse) {
            try {
                if (!cachedVerses) cachedVerses = await loadVersesData();
                const verse = pickDailyVerse(cachedVerses, dateKey);
                renderDailyVerse(dailyVerseEl, verse, true);
            } catch {
                renderDailyVerse(dailyVerseEl, null, false);
            }
        } else {
            renderDailyVerse(dailyVerseEl, null, false);
        }
    }

    function tick() {
        try {
            const now = new Date();
            if (isMidnightCrossed(lastTickDate, now)) {
                lastTickDate = now;
                init();
                return;
            }
            lastTickDate = now;

            const todayTimings = getTodayTimings();
            const tomorrowTimings = getTomorrowTimings();
            if (!todayTimings) return;

            const { target, label } = getTarget(todayTimings, now, getCalendar(), tomorrowTimings);
            const remaining = target.getTime() - now.getTime();

            if (remaining <= 0) {
                init();
                return;
            }

            if (label !== lastActiveLabel) {
                lastActiveLabel = label;
                renderPrayerTimes(prayerTimesEl, todayTimings, now);
            }

            if (countdownEl) countdownEl.textContent = formatCountdown(remaining);
            if (labelEl) labelEl.textContent = label;
        } catch (err) {
            console.error("Tick error:", err);
        }
    }

    async function init() {
        const seq = ++initSeq;
        if (tickInterval) {
            clearInterval(tickInterval);
            tickInterval = null;
        }

        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        setLastDateKey(formatDateForLookup(now));
        lastTickDate = now;

        updateDateLine(now);
        renderOptionalFeatures(now);

        try {
            const [todayRes, tomorrowRes] = await Promise.all([
                resolveTimings(getCalendar(), getCity(), now, {
                    onImmediate: (stale) => {
                        if (seq !== initSeq) return;
                        setTodayTimings(stale.timings);
                        setSourceStatus(stale.status);
                        renderPrayerTimes(prayerTimesEl, stale.timings, now);
                        updateCalendarDescription(stale.status);
                        showCountdown();
                    },
                }),
                resolveTimings(getCalendar(), getCity(), tomorrow).catch(() => null),
            ]);
            if (seq !== initSeq) return;

            setTodayTimings(todayRes.timings);
            setTomorrowTimings(tomorrowRes ? tomorrowRes.timings : todayRes.timings);
            setSourceStatus(todayRes.status);

            updateCalendarDescription(todayRes.status);
            renderPrayerTimes(prayerTimesEl, todayRes.timings, now);
            showCountdown();

            tick();
            if (seq !== initSeq) return;
            if (tickInterval) clearInterval(tickInterval);
            tickInterval = setInterval(tick, 1000);
        } catch (err) {
            if (seq !== initSeq) return;
            showError(err?.message);
        }
    }

    async function bootstrap() {
        const prefs = await getPreferences();
        setCity(prefs.city);
        setCalendar(prefs.calendar);
        setTheme(prefs.theme);
        setFeatures(prefs.features);
        applyTheme(prefs.theme);

        populateCities();
        if (calendarSelect) calendarSelect.value = getCalendar();

        initSettingsController();
        initImsakiyeDrawer({ getActiveCity: getCity, getActiveCalendar: getCalendar });

        window.addEventListener("settings-changed", () => init());
        window.addEventListener("features-changed", () => renderOptionalFeatures(new Date()));

        if (retryBtn) {
            retryBtn.addEventListener("click", () => init());
        }

        document.addEventListener("visibilitychange", () => {
            document.body.classList.toggle("animations-paused", document.hidden);
            if (!document.hidden) {
                const now = new Date();
                if (getLastDateKey() && getLastDateKey() !== formatDateForLookup(now)) {
                    init();
                } else {
                    tick();
                }
            }
        });

        await init();

        if (prefs.features.autoLocation) {
            detectCityFromGeolocation().then(async (res) => {
                if (res.ok && res.city !== getCity()) {
                    await handleCitySelection(res.city);
                    window.dispatchEvent(new CustomEvent("city-synced"));
                }
            });
        }
    }

    bootstrap();
})();
