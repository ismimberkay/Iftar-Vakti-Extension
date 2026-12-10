import { parseTimeToDate } from "./date-time.js";

function cleanTime(t) {
    return String(t || "").replace(/\s*\(.*\)/, "").trim();
}

function tooltipHtml(text) {
    return String(text || "").replace(/\n/g, "<br>");
}

export function renderPrayerTimes(container, todayTimings, now = new Date()) {
    if (!container || !todayTimings) return;

    const isSuleymaniye = todayTimings._source === "suleymaniye" && Boolean(todayTimings.Seher);
    const times = [];

    if (isSuleymaniye) {
        times.push({
            label: "Sahur",
            sublabel: "Sahura Kalkış",
            tooltip: "Fecr-i Kâzib — Sahur için\nkalkılacak en geç vakit",
            time: todayTimings.Seher,
        });
    }

    times.push(
        {
            label: "İmsak",
            sublabel: "Oruç Başlangıcı",
            tooltip: "Sabah namazı vakti girer,\noruç bu saatte başlar",
            time: todayTimings.Imsak,
        },
        {
            label: "Güneş",
            sublabel: "Güneş Doğuşu",
            tooltip: "Sabah namazı vakti biter,\ngüneş doğar",
            time: todayTimings.Sunrise,
        },
        {
            label: "Öğle",
            sublabel: "Öğle Namazı",
            tooltip: "Öğle namazı vakti",
            time: todayTimings.Dhuhr,
        },
        {
            label: "İkindi",
            sublabel: "İkindi Namazı",
            tooltip: "İkindi namazı vakti",
            time: todayTimings.Asr,
        },
        {
            label: "İftar",
            sublabel: "Akşam / İftar",
            tooltip: "Güneş batar, oruç açılır,\nakşam namazı vakti girer",
            time: todayTimings.Maghrib,
        },
        {
            label: "Yatsı",
            sublabel: "Yatsı Namazı",
            tooltip: "Yatsı namazı vakti",
            time: todayTimings.Isha,
        }
    );

    let activeIndex = -1;
    for (let i = times.length - 1; i >= 0; i--) {
        const prayerDate = parseTimeToDate(times[i].time, now);
        if (now >= prayerDate) {
            activeIndex = i;
            break;
        }
    }

    container.innerHTML = times
        .map(
            (item, idx) => `
            <div class="prayer-time-item${idx === activeIndex ? " active" : ""}">
                <span class="tooltip">${tooltipHtml(item.tooltip)}</span>
                <span class="time-label">${item.label}</span>
                <span class="time-sublabel">${item.sublabel}</span>
                <span class="time-value">${cleanTime(item.time)}</span>
            </div>`
        )
        .join("");
}
