#!/usr/bin/env node
/**
 * Maintenance script (NOT used at runtime).
 * Downloads the verified Turkish Quran translation from QuranEnc.com
 * and bundles short, unaltered verses into data/quran/tr-verses.json.
 *
 * Usage: node tools/fetch-quranenc.js
 */
const fs = require("fs");
const path = require("path");

const TRANSLATION_KEY = "turkish_shaban";
const MIN_LEN = 45;
const MAX_LEN = 165;
const CONCURRENCY = 6;

const SURAH_NAMES_TR = [
    "Fâtiha", "Bakara", "Âl-i İmrân", "Nisâ", "Mâide", "En'âm", "A'râf", "Enfâl",
    "Tevbe", "Yûnus", "Hûd", "Yûsuf", "Ra'd", "İbrâhîm", "Hicr", "Nahl",
    "İsrâ", "Kehf", "Meryem", "Tâhâ", "Enbiyâ", "Hac", "Mü'minûn", "Nûr",
    "Furkân", "Şuarâ", "Neml", "Kasas", "Ankebût", "Rûm", "Lokmân", "Secde",
    "Ahzâb", "Sebe'", "Fâtır", "Yâsîn", "Sâffât", "Sâd", "Zümer", "Mü'min",
    "Fussilet", "Şûrâ", "Zuhruf", "Duhân", "Câsiye", "Ahkâf", "Muhammed", "Fetih",
    "Hucurât", "Kâf", "Zâriyât", "Tûr", "Necm", "Kamer", "Rahmân", "Vâkıa",
    "Hadîd", "Mücâdele", "Haşr", "Mümtehine", "Saf", "Cum'a", "Münâfikûn", "Teğâbün",
    "Talâk", "Tahrîm", "Mülk", "Kalem", "Hâkka", "Meâric", "Nûh", "Cin",
    "Müzzemmil", "Müddessir", "Kıyâme", "İnsân", "Mürselât", "Nebe'", "Nâziât", "Abese",
    "Tekvîr", "İnfitâr", "Mutaffifîn", "İnşikâk", "Bürûc", "Târık", "A'lâ", "Gâşiye",
    "Fecr", "Beled", "Şems", "Leyl", "Duhâ", "İnşirâh", "Tîn", "Alak",
    "Kadir", "Beyyine", "Zilzâl", "Âdiyât", "Kâria", "Tekâsür", "Asr", "Hümeze",
    "Fîl", "Kureyş", "Mâûn", "Kevser", "Kâfirûn", "Nasr", "Tebbet", "İhlâs",
    "Felak", "Nâs",
];

async function fetchJson(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return res.json();
}

async function main() {
    const listData = await fetchJson("https://quranenc.com/api/v1/translations/list/tr");
    const meta = (listData.translations || []).find((t) => t.key === TRANSLATION_KEY);
    if (!meta) {
        throw new Error(`Translation key "${TRANSLATION_KEY}" not found in QuranEnc list.`);
    }

    console.log(`Fetching ${meta.key} — ${meta.title} (v${meta.version})...`);
    const verses = [];

    for (let start = 1; start <= 114; start += CONCURRENCY) {
        const batch = [];
        for (let s = start; s < start + CONCURRENCY && s <= 114; s++) {
            batch.push(
                fetchJson(`https://quranenc.com/api/v1/translation/sura/${TRANSLATION_KEY}/${s}`).then((json) => ({
                    sura: s,
                    rows: json.result || [],
                }))
            );
        }
        const results = await Promise.all(batch);
        for (const { sura, rows } of results) {
            for (const row of rows) {
                const text = String(row.translation || "").trim();
                const aya = Number(row.aya);
                if (!text || !aya) continue;
                // Filter by length & complete sentence without altering text
                if (text.length >= MIN_LEN && text.length <= MAX_LEN && /[.!?"]$/.test(text)) {
                    verses.push([sura, aya, text]);
                }
            }
        }
    }

    const outDir = path.join(__dirname, "..", "data", "quran");
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, "tr-verses.json");

    const payload = {
        meta: {
            key: meta.key,
            title: meta.title,
            version: meta.version,
            source: "QuranEnc.com",
            url: "https://quranenc.com",
            fetchedAt: new Date().toISOString().slice(0, 10),
            verseCount: verses.length,
        },
        surahs: SURAH_NAMES_TR,
        verses,
    };

    fs.writeFileSync(outPath, JSON.stringify(payload), "utf8");
    const sizeKb = (fs.statSync(outPath).size / 1024).toFixed(1);
    console.log(`Wrote ${verses.length} verses to ${outPath} (${sizeKb} KB)`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
