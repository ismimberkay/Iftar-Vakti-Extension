import { CITIES } from "../cities.js";

const EARTH_RADIUS_KM = 6371;

function toRad(deg) {
    return (deg * Math.PI) / 180;
}

export function haversineKm(lat1, lon1, lat2, lon2) {
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestCity(lat, lon) {
    if (typeof lat !== "number" || typeof lon !== "number" || !Number.isFinite(lat) || !Number.isFinite(lon)) {
        return null;
    }
    let best = null;
    let minDist = Infinity;
    for (const city of CITIES) {
        const d = haversineKm(lat, lon, city.lat, city.lon);
        if (d < minDist) {
            minDist = d;
            best = city;
        }
    }
    return best ? { city: best, distanceKm: Math.round(minDist) } : null;
}

export function detectCityFromGeolocation(options = {}) {
    return new Promise((resolve) => {
        if (typeof navigator === "undefined" || !navigator.geolocation) {
            resolve({ ok: false, message: "Tarayıcı konum özelliğini desteklemiyor." });
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const { latitude, longitude } = pos.coords;
                const match = findNearestCity(latitude, longitude);
                if (!match) {
                    resolve({ ok: false, message: "Konuma uygun il bulunamadı." });
                    return;
                }
                resolve({ ok: true, city: match.city.name, distanceKm: match.distanceKm });
            },
            (err) => {
                if (err?.code === 1) {
                    resolve({ ok: false, message: "Konum izni reddedildi; seçili şehir korundu." });
                } else if (err?.code === 3) {
                    resolve({ ok: false, message: "Konum isteği zaman aşımına uğradı." });
                } else {
                    resolve({ ok: false, message: "Konum bilgisi alınamadı; seçili şehir korundu." });
                }
            },
            {
                enableHighAccuracy: false,
                timeout: options.timeout ?? 8000,
                maximumAge: options.maximumAge ?? 5 * 60 * 1000,
            }
        );
    });
}
