const fs = require("fs");
const path = require("path");

const baseDir = path.join(__dirname, "..", "data", "suleymaniye");
const indexPath = path.join(baseDir, "index.json");
const index = JSON.parse(fs.readFileSync(indexPath, "utf8"));

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const folderYears = fs
  .readdirSync(baseDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^\d{4}$/.test(d.name))
  .map((d) => Number(d.name))
  .sort((a, b) => a - b);

const expectedYears = "2026,2027,2028,2029,2030,2031";
assert(folderYears.join(",") === expectedYears, `Klasör yılları beklenenle uyuşmuyor: ${folderYears.join(",")}`);
assert(Array.isArray(index.cities) && index.cities.length === 81, "index.cities 81 il içermiyor");
assert(
  index.cities.every((city) => Array.isArray(city.years) && city.years.join(",") === expectedYears),
  "şehir years dizisi beklenen yılları içermiyor"
);
assert(index.cities.every((city) => Array.isArray(city.missingDays)), "şehir missingDays dizisi eksik");

console.log("PASS: Süleymaniye index şeması");
