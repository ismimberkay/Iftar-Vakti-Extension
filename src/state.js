const appState = {
    city: "Adana",
    calendar: "diyanet",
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
