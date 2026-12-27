import { formatDateForLookup } from "../date-time.js";
import { resolveTimings as resolveDiyanet } from "./diyanet-provider.js";
import { resolveTimings as resolveSuleymaniye } from "./suleymaniye-provider.js";

export async function resolveTimings(calendar, city, date = new Date(), options = {}) {
    const dateKey = formatDateForLookup(date);

    if (calendar === "suleymaniye") {
        const suleymaniyeResult = await resolveSuleymaniye(city, date);
        if (suleymaniyeResult) {
            return {
                date: dateKey,
                city,
                timings: suleymaniyeResult.timings,
                status: suleymaniyeResult.status,
            };
        }

        const fallbackResult = await resolveDiyanet(city, date, options);
        if (!fallbackResult) return null;
        return {
            date: dateKey,
            city,
            timings: fallbackResult.timings,
            status: {
                ...fallbackResult.status,
                label: "Ramazan dışı · Diyanet yöntemi",
            },
        };
    }

    const diyanetResult = await resolveDiyanet(city, date, options);
    if (!diyanetResult) return null;
    return {
        date: dateKey,
        city,
        timings: diyanetResult.timings,
        status: diyanetResult.status,
    };
}
