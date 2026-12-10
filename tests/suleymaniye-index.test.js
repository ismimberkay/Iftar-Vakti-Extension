const fs = require("fs");
const path = require("path");

const indexPath = path.join(__dirname, "..", "data", "suleymaniye", "index.json");
const index = JSON.parse(fs.readFileSync(indexPath, "utf8"));

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

assert(Array.isArray(index.years), "index.years dizisi eksik");
assert(index.years.join(",") === "2026,2027,2028,2029,2030,2031", "index.years beklenen yılları içermiyor");
assert(Array.isArray(index.missingDays), "index.missingDays dizisi eksik");
assert(index.cities.length === 81, "index.cities 81 il içermiyor");
assert(index.cities.every((city) => Array.isArray(city.missingDays)), "şehir missingDays dizisi eksik");

console.log("PASS: Süleymaniye index şeması");
