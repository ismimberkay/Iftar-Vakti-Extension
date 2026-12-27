import { DEFAULT_PREFERENCES } from "./storage.js";

const appState = {
    city: DEFAULT_PREFERENCES.city,
    calendar: DEFAULT_PREFERENCES.calendar,
    theme: DEFAULT_PREFERENCES.theme,
    features: { ...DEFAULT_PREFERENCES.features },
    todayTimings: null,
    tomorrowTimings: null,
    sourceStatus: null,
    lastDateKey: null,
};

export function getCity() {
    return appState.city;
}

export function setCity(city) {
    appState.city = city;
}

export function getCalendar() {
    return appState.calendar;
}

export function setCalendar(calendar) {
    appState.calendar = calendar;
}

export function getTheme() {
    return appState.theme;
}

export function setTheme(theme) {
    appState.theme = theme;
}

export function getFeatures() {
    return { ...appState.features };
}

export function setFeatures(features) {
    appState.features = { ...DEFAULT_PREFERENCES.features, ...(features || {}) };
}

export function getTodayTimings() {
    return appState.todayTimings;
}

export function setTodayTimings(timings) {
    appState.todayTimings = timings;
}

export function getTomorrowTimings() {
    return appState.tomorrowTimings;
}

export function setTomorrowTimings(timings) {
    appState.tomorrowTimings = timings;
}

export function getSourceStatus() {
    return appState.sourceStatus;
}

export function setSourceStatus(status) {
    appState.sourceStatus = status;
}

export function getLastDateKey() {
    return appState.lastDateKey;
}

export function setLastDateKey(dateKey) {
    appState.lastDateKey = dateKey;
}
