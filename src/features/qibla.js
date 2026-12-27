import { getCityByName } from "../cities.js";

const KAABA_LAT = 21.4225;
const KAABA_LON = 39.8262;

const DIRECTIONS_TR = [
    "Kuzey",
    "Kuzeydoğu",
    "Doğu",
    "Güneydoğu",
    "Güney",
    "Güneybatı",
    "Batı",
    "Kuzeybatı",
];

function toRad(deg) {
    return (deg * Math.PI) / 180;
}

function toDeg(rad) {
    return (rad * 180) / Math.PI;
}

export function calculateQiblaBearing(lat, lon) {
    const phi1 = toRad(lat);
    const phi2 = toRad(KAABA_LAT);
    const dLam = toRad(KAABA_LON - lon);
    const y = Math.sin(dLam) * Math.cos(phi2);
    const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLam);
    const bearing = (toDeg(Math.atan2(y, x)) + 360) % 360;
    return Math.round(bearing) % 360;
}

export function bearingToTurkishDirection(deg) {
    const normalized = ((deg % 360) + 360) % 360;
    const idx = Math.round(normalized / 45) % 8;
    return DIRECTIONS_TR[idx];
}

export function getQiblaForCity(cityName) {
    const city = getCityByName(cityName);
    if (!city) return null;
    const degrees = calculateQiblaBearing(city.lat, city.lon);
    const direction = bearingToTurkishDirection(degrees);
    return {
        degrees,
        direction,
        label: `Kuzeyden ${degrees}° (${direction})`,
    };
}

export function renderQibla(container, cityName, enabled) {
    if (!container) return;
    if (!enabled) {
        container.hidden = true;
        container.innerHTML = "";
        return;
    }
    const info = getQiblaForCity(cityName);
    if (!info) {
        container.hidden = true;
        container.innerHTML = "";
        return;
    }

    container.hidden = false;
    container.innerHTML = `
        <svg class="qibla-compass" viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">
            <circle cx="14" cy="14" r="12" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="1.5"/>
            <text x="14" y="6.5" text-anchor="middle" font-size="4.5" fill="currentColor" opacity="0.6" font-weight="700">K</text>
            <g transform="rotate(${info.degrees} 14 14)">
                <polygon points="14,5 16.3,14 14,12.5 11.7,14" fill="var(--accent-color)"/>
                <polygon points="14,22 15.5,14 14,15 12.5,14" fill="currentColor" opacity="0.35"/>
            </g>
        </svg>
        <span class="qibla-text">Kıble: ${info.label}</span>
    `;
}
