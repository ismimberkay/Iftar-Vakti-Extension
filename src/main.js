import { CITIES } from "./cities.js";
import { formatCountdown, getTarget } from "./countdown.js";
import { formatDateForLookup, formatDisplayDate, isMidnightCrossed } from "./date-time.js";
import { renderPrayerTimes } from "./prayer-renderer.js";
import { resolveTimings } from "./providers/index.js";
import { initSettingsController } from "./settings/settings-controller.js";
import {
    getCalendar,
    getCity,
    getLastDateKey,
    getTodayTimings,
    getTomorrowTimings,
    setCalendar,
    setCity,
    setLastDateKey,
    setSourceStatus,
    setTodayTimings,
    setTomorrowTimings,
} from "./state.js";
import { getPreferences } from "./storage.js";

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

    let tickInterval = null;
    let lastTickDate = new Date();
    let lastActiveLabel = "";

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
        if (tickInterval) {
            clearInterval(tickInterval);
            tickInterval = null;
        }

        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        setLastDateKey(formatDateForLookup(now));
        lastTickDate = now;

        try {
            const [todayRes, tomorrowRes] = await Promise.all([
                resolveTimings(getCalendar(), getCity(), now, {
                    onImmediate: (stale) => {
                        setTodayTimings(stale.timings);
                        setSourceStatus(stale.status);
                        renderPrayerTimes(prayerTimesEl, stale.timings, now);
                        updateCalendarDescription(stale.status);
                        showCountdown();
                    },
                }),
                resolveTimings(getCalendar(), getCity(), tomorrow).catch(() => null),
            ]);

            setTodayTimings(todayRes.timings);
            setTomorrowTimings(tomorrowRes ? tomorrowRes.timings : todayRes.timings);
            setSourceStatus(todayRes.status);

            if (dateInfoEl) dateInfoEl.textContent = formatDisplayDate(now);
            updateCalendarDescription(todayRes.status);
            renderPrayerTimes(prayerTimesEl, todayRes.timings, now);
            showCountdown();

            tick();
            tickInterval = setInterval(tick, 1000);
        } catch (err) {
            showError(err?.message);
        }
    }

    async function bootstrap() {
        const prefs = await getPreferences();
        if (prefs.city) setCity(prefs.city);
        if (prefs.calendar) setCalendar(prefs.calendar);

        populateCities();
        if (calendarSelect) calendarSelect.value = getCalendar();

        initSettingsController();
        window.addEventListener("settings-changed", () => init());

        if (retryBtn) {
            retryBtn.addEventListener("click", () => init());
        }

        document.addEventListener("visibilitychange", () => {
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
    }

    bootstrap();
})();
