const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateHHmm(str) {
    if (typeof str !== "string") return false;
    return HHMM_RE.test(str.trim());
}

export function validateDate(str) {
    if (typeof str !== "string") return false;
    const s = str.trim();
    if (!DATE_RE.test(s)) return false;
    const [y, m, d] = s.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return (
        dt.getUTCFullYear() === y &&
        dt.getUTCMonth() === m - 1 &&
        dt.getUTCDate() === d
    );
}

function toMinutes(hhmm) {
    const [h, m] = hhmm.trim().split(":").map(Number);
    return h * 60 + m;
}

export function validateTimings(obj) {
    if (!obj || typeof obj !== "object") {
        return { valid: false, error: "Geçersiz vakit nesnesi." };
    }

    const required = [
        ["Imsak", ["Imsak", "imsak"]],
        ["Gunes", ["Gunes", "Sunrise", "gunes", "sabah_sonu"]],
        ["Ogle", ["Ogle", "Dhuhr", "ogle"]],
        ["Ikindi", ["Ikindi", "Asr", "ikindi"]],
        ["Aksam", ["Aksam", "Maghrib", "aksam"]],
        ["Yatsi", ["Yatsi", "Isha", "yatsi"]],
    ];

    const optional = [
        ["Seher", ["Seher", "seher"]],
        ["YatsiSonu", ["YatsiSonu", "IshaSonu", "yatsiSonu", "yatsi_sonu"]],
    ];

    const pick = (keys) => {
        for (const k of keys) {
            if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== "") {
                return String(obj[k]).trim();
            }
        }
        return "";
    };

    const resolved = {};
    for (const [canon, aliases] of required) {
        const val = pick(aliases);
        if (!val || !validateHHmm(val)) {
            return { valid: false, error: `${canon} geçerli HH:mm formatında olmalıdır.` };
        }
        resolved[canon] = val;
    }

    for (const [canon, aliases] of optional) {
        const val = pick(aliases);
        if (val) {
            if (!validateHHmm(val)) {
                return { valid: false, error: `${canon} geçerli HH:mm formatında olmalıdır.` };
            }
            resolved[canon] = val;
        }
    }

    const order = ["Seher", "Imsak", "Gunes", "Ogle", "Ikindi", "Aksam", "Yatsi", "YatsiSonu"];
    let prevName = null;
    let prevMin = -1;
    for (const key of order) {
        const val = resolved[key];
        if (!val) continue;
        let mins = toMinutes(val);
        if (key === "YatsiSonu" && mins < prevMin && resolved.Imsak && mins < toMinutes(resolved.Imsak)) {
            mins += 1440;
        }
        if (mins < prevMin) {
            return { valid: false, error: `Kronolojik sıra hatası: ${prevName} > ${key}.` };
        }
        prevName = key;
        prevMin = mins;
    }

    return { valid: true, timings: resolved };
}

export function parseCSVRow(line, headers) {
    if (typeof line !== "string" || !Array.isArray(headers) || headers.length === 0) {
        return { valid: false, error: "Geçersiz CSV satırı veya başlık." };
    }
    const cols = line.split(",").map((c) => c.trim());
    if (cols.length < headers.length) {
        return { valid: false, error: "Eksik sütun sayısı." };
    }

    const raw = {};
    headers.forEach((h, idx) => {
        raw[String(h).trim()] = cols[idx] ?? "";
    });

    const date = raw.date || raw.tarih || "";
    const city = raw.city || raw.sehir || "";
    if (!validateDate(date)) {
        return { valid: false, error: `Geçersiz tarih: ${date}` };
    }
    if (!city) {
        return { valid: false, error: "Şehir alanı boş." };
    }

    const check = validateTimings({
        Seher: raw.seher,
        Imsak: raw.imsak,
        Gunes: raw.gunes,
        Ogle: raw.ogle,
        Ikindi: raw.ikindi,
        Aksam: raw.aksam,
        Yatsi: raw.yatsi,
        YatsiSonu: raw.yatsiSonu || raw.yatsi_sonu,
    });

    if (!check.valid) {
        return { valid: false, error: check.error };
    }

    return { valid: true, date, city, timings: check.timings };
}
