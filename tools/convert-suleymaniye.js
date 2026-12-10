const fs = require("fs");
const path = require("path");

const FIELD_MAP = [
  ["seher", "Seher", false],
  ["imsak", "Imsak", true],
  ["sabah_sonu", "Gunes", true],
  ["ogle", "Ogle", true],
  ["ikindi", "Ikindi", true],
  ["aksam", "Aksam", true],
  ["yatsi", "Yatsi", true],
  ["yatsi_sonu", "YatsiSonu", false],
];

const ORDER = ["Seher", "Imsak", "Gunes", "Ogle", "Ikindi", "Aksam", "Yatsi", "YatsiSonu"];
const SCHEMA_VERSION = 1;
const SOURCE_URL = "https://www.suleymaniyetakvimi.com/";

const EXPECTED_MONTHS = {
  2026: [2, 3],
  2027: [2, 3],
  2028: [1, 2],
  2029: [1, 2],
  2030: [1, 2, 12],
  2031: [1],
};

function expectedDatesForYear(year) {
  const months = EXPECTED_MONTHS[year];
  if (!months) return null;
  const dates = [];
  for (const month of months) {
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    for (let day = 1; day <= last; day += 1) {
      dates.push(`${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
    }
  }
  return dates;
}

function parseArgs(argv) {
  const args = { input: "raw", out: path.join("..", "data", "suleymaniye") };
  for (let i = 2; i < argv.length; i += 1) {
    const key = argv[i];
    if (key === "--input") args.input = argv[++i];
    else if (key === "--out") args.out = argv[++i];
  }
  return args;
}

function isValidTime(value) {
  if (typeof value !== "string") return false;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return Boolean(match);
}

function toMinutes(value) {
  const [h, m] = value.split(":");
  return Number(h) * 60 + Number(m);
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function mapDay(raw, errors, slug) {
  const date = String(raw.tarih || "");
  if (!isValidDate(date)) {
    errors.push(`${slug}: gecersiz tarih "${date}"`);
    return null;
  }
  const day = {};
  for (const [src, dst, required] of FIELD_MAP) {
    const value = String(raw[src] || "");
    if (!value) {
      if (required) {
        errors.push(`${slug} ${date}: zorunlu alan eksik "${dst}"`);
        return null;
      }
      continue;
    }
    if (!isValidTime(value)) {
      errors.push(`${slug} ${date}: gecersiz saat ${dst}="${value}"`);
      return null;
    }
    day[dst] = value;
  }
  let previous = -1;
  for (const key of ORDER) {
    if (!(key in day)) continue;
    const minutes = toMinutes(day[key]);
    if (minutes < previous) {
      errors.push(`${slug} ${date}: vakitler kronolojik degil (${key})`);
      return null;
    }
    previous = minutes;
  }
  return { date, day, hicri: String(raw.hicri_tarih || "") };
}

function convertCity(filePath, errors) {
  const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (!Array.isArray(parsed.vakitler)) {
    errors.push(`${path.basename(filePath)}: "vakitler" dizisi yok (eski sema olabilir)`);
    return null;
  }
  const slug = String(parsed.slug || path.basename(filePath, ".json"));
  const cityName = String(parsed.sehir || slug);
  const timezone = String(parsed.saat_dilimi || "Europe/Istanbul");
  const byYear = new Map();
  const hijriByYear = new Map();
  for (const raw of parsed.vakitler) {
    const mapped = mapDay(raw, errors, slug);
    if (!mapped) continue;
    const year = mapped.date.slice(0, 4);
    if (!byYear.has(year)) byYear.set(year, {});
    byYear.get(year)[mapped.date] = mapped.day;
    if (mapped.hicri) {
      if (!hijriByYear.has(year)) hijriByYear.set(year, {});
      hijriByYear.get(year)[mapped.date] = mapped.hicri;
    }
  }
  return { slug, cityName, timezone, byYear, hijriByYear };
}

function titleCaseCity(name) {
  const lower = name.toLocaleLowerCase("tr-TR");
  return lower.replace(/(^|[\s(\/-])([a-zçğıöşü])/g, (m, pre, ch) => pre + ch.toLocaleUpperCase("tr-TR"));
}

function run() {
  const args = parseArgs(process.argv);
  const inputDir = path.resolve(args.input);
  const outDir = path.resolve(args.out);
  const errors = [];
  const generatedAt = new Date().toISOString();
  const cityIndex = [];

  const files = fs.readdirSync(inputDir).filter((f) => f.endsWith(".json") && !f.endsWith(".tmp"));
  if (files.length === 0) {
    console.error(`Girdi klasorunde JSON yok: ${inputDir}`);
    process.exit(1);
  }

  for (const file of files) {
    const city = convertCity(path.join(inputDir, file), errors);
    if (!city) continue;
    const years = [...city.byYear.keys()].sort();
    const displayName = titleCaseCity(city.cityName);
    const missingDays = [];
    for (const year of years) {
      const days = city.byYear.get(year);
      const dates = Object.keys(days).sort();
      const expected = expectedDatesForYear(Number(year));
      if (!expected) {
        errors.push(`${city.slug} ${year}: EXPECTED_MONTHS tablosunda yok, eksik gun hesaplanamadi`);
      } else {
        for (const date of expected) {
          if (!(date in days)) missingDays.push(date);
        }
      }
      const output = {
        schemaVersion: SCHEMA_VERSION,
        source: "suleymaniye-packaged",
        city: displayName,
        citySlug: city.slug,
        year: Number(year),
        timezone: city.timezone,
        generatedAt,
        sourceUrl: SOURCE_URL,
        days: {},
        hijri: city.hijriByYear.get(year) || {},
      };
      for (const date of dates) output.days[date] = days[date];
      const yearDir = path.join(outDir, year);
      fs.mkdirSync(yearDir, { recursive: true });
      const outFile = path.join(yearDir, `${city.slug}.json`);
      fs.writeFileSync(outFile, `${JSON.stringify(output, null, 2)}\n`, "utf8");
      console.log(`${displayName} ${year}: ${dates.length} gun -> ${path.relative(outDir, outFile)}`);
    }
    if (missingDays.length > 0) {
      errors.push(`${city.slug}: ${missingDays.length} eksik gun (${missingDays[0]} - ${missingDays[missingDays.length - 1]})`);
    }
    cityIndex.push({
      slug: city.slug,
      name: displayName,
      years: years.map(Number),
      missingDays: missingDays.sort(),
    });
  }

  cityIndex.sort((a, b) => a.name.localeCompare(b.name, "tr"));
  const index = {
    schemaVersion: SCHEMA_VERSION,
    source: "suleymaniye-packaged",
    generatedAt,
    sourceUrl: SOURCE_URL,
    notes: "Yalnizca Ramazan aylari. Resmi API degildir, Suleymaniye Takvimi sitesinden derlenmistir.",
    cities: cityIndex,
  };
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.json"), `${JSON.stringify(index, null, 2)}\n`, "utf8");

  console.log(`\nindex.json yazildi: ${cityIndex.length} il`);
  if (errors.length > 0) {
    console.log(`\nAtlanan gun/dosya: ${errors.length}`);
    for (const line of errors.slice(0, 40)) console.log(`  - ${line}`);
    if (errors.length > 40) console.log(`  ... ve ${errors.length - 40} satir daha`);
  } else {
    console.log("\nHata yok.");
  }
}

run();
