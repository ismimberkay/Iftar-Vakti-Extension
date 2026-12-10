"""
Süleymaniye Takvimi Ramazan Vakitleri Toplu Çekimi
--------------------------------------------------
81 il merkezi için Ramazan aylarını (Hicri 1447-1452) kapsayan Miladi ayları
Süleymaniye Takvimi REST API üzerinden çeker ve raw/{il}.json dosyalarına yazar.
Ramazan'ın hangi Miladi aylara denk geldiği hijridate ile çalışma anında
hesaplanır, sabit tablo kullanılmaz.
"""

import argparse
import json
import os
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

import requests
from hijridate import Hijri

from scraper import (
    API_BASE_URL,
    SuleymaniyeTakvimiScraper,
    match_location_item,
    normalize_turkish,
    parse_prayer_day,
)

RAMADAN_HIJRI_YEARS = [1447, 1448, 1449, 1450, 1451, 1452]
RAMADAN_MONTH = 9

REQUEST_DELAY_SECONDS = 0.35
MAX_RETRIES = 3


def ramadan_gregorian_months() -> List[Tuple[int, int]]:
    months: Set[Tuple[int, int]] = set()
    for hijri_year in RAMADAN_HIJRI_YEARS:
        for hijri_day in range(1, 31):
            try:
                gregorian = Hijri(hijri_year, RAMADAN_MONTH, hijri_day).to_gregorian()
            except (ValueError, OverflowError):
                continue
            months.add((gregorian.year, gregorian.month))
    return sorted(months)


def expected_month_keys(months: List[Tuple[int, int]]) -> Set[str]:
    return {f"{year:04d}-{month:02d}" for year, month in months}


class BulkSuleymaniyeScraper(SuleymaniyeTakvimiScraper):
    """Ağ hatalarında yeniden deneme yapan toplu çekim istemcisi."""

    def __init__(
        self,
        delay: float = REQUEST_DELAY_SECONDS,
        timeout: int = 20,
        max_retries: int = MAX_RETRIES,
    ) -> None:
        super().__init__(delay=delay, timeout=timeout)
        self.max_retries = max(1, max_retries)

    def _get_json(self, endpoint: str, params: Optional[Dict[str, Any]] = None) -> Any:
        url = f"{API_BASE_URL}{endpoint}"
        last_exc: Optional[Exception] = None

        for attempt in range(1, self.max_retries + 1):
            try:
                response = self.session.get(url, params=params, timeout=self.timeout)
                response.raise_for_status()
                return response.json()
            except (requests.exceptions.RequestException, ValueError) as exc:
                last_exc = exc
                if attempt < self.max_retries:
                    time.sleep(attempt * 1.0)
            finally:
                if self.delay > 0:
                    time.sleep(self.delay)

        raise RuntimeError(
            f"{self.max_retries} deneme sonunda istek başarısız ({url}): {last_exc}"
        ) from last_exc


def city_slug(city_name: str) -> str:
    cleaned = city_name.split("(")[0]
    slug = normalize_turkish(cleaned, ascii_fold=True)
    return "-".join(slug.split())


def load_city_output(file_path: Path) -> Optional[Dict[str, Any]]:
    if not file_path.exists():
        return None
    try:
        data = json.loads(file_path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if isinstance(data, dict) and isinstance(data.get("vakitler"), list):
        return data
    return None


def is_city_complete(data: Optional[Dict[str, Any]], required_months: Set[str]) -> bool:
    if not data:
        return False
    present = {str(item.get("tarih", ""))[:7] for item in data.get("vakitler", [])}
    if not required_months.issubset(present):
        return False
    sample = data.get("vakitler", [{}])[0]
    return "seher" in sample and "yatsi_sonu" in sample


def save_city_output_atomic(file_path: Path, data: Dict[str, Any]) -> None:
    file_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = file_path.with_suffix(".json.tmp")
    tmp_path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    os.replace(tmp_path, file_path)


def fetch_city_center(
    scraper: BulkSuleymaniyeScraper,
    country_code: str,
    country_name: str,
    city_code: str,
    city_name: str,
    months: List[Tuple[int, int]],
) -> Dict[str, Any]:
    region_info = scraper.get_region_coordinates(country_code, city_code, "")
    latitude = region_info.get("latitude")
    longitude = region_info.get("longitude")
    if latitude is None or longitude is None:
        raise RuntimeError(f"{city_name} için koordinat bilgisi alınamadı.")

    vakitler: List[Dict[str, str]] = []
    for year, month in months:
        raw_days = scraper.get_monthly_times(latitude, longitude, month, year)
        for day in raw_days:
            vakitler.append(parse_prayer_day(day))

    vakitler.sort(key=lambda item: item.get("tarih", ""))

    return {
        "ulke": country_name,
        "sehir": city_name,
        "sehir_kodu": city_code,
        "slug": city_slug(city_name),
        "enlem": latitude,
        "boylam": longitude,
        "saat_dilimi": region_info.get("timezone", "Europe/Istanbul"),
        "merkez_adi": region_info.get("cityNameFromTimezone", ""),
        "vakitler": vakitler,
    }


def run_bulk_scrape(
    output_dir: Path,
    cities_filter: Optional[List[str]] = None,
    force: bool = False,
) -> None:
    months = ramadan_gregorian_months()
    required_months = expected_month_keys(months)
    month_labels = ", ".join(f"{y}-{m:02d}" for y, m in months)
    print(f"Çekilecek aylar ({len(months)}): {month_labels}", flush=True)

    with BulkSuleymaniyeScraper() as scraper:
        countries = scraper.get_countries()
        tr_country = match_location_item(countries, "TR", "Ülke")
        country_code = str(tr_country["code"])
        country_name = str(tr_country["name"])

        tr_cities = scraper.get_cities(country_code)

        if cities_filter:
            targets = [match_location_item(tr_cities, name, "Şehir") for name in cities_filter]
        else:
            targets = tr_cities

        total = len(targets)
        for index, city_item in enumerate(targets, start=1):
            city_code = str(city_item["code"])
            city_name = str(city_item["name"])
            out_file = output_dir / f"{city_slug(city_name)}.json"

            if not force and is_city_complete(load_city_output(out_file), required_months):
                print(f"[{index}/{total}] {city_name} atlandı (tamamlanmış)", flush=True)
                continue

            city_data = fetch_city_center(
                scraper=scraper,
                country_code=country_code,
                country_name=country_name,
                city_code=city_code,
                city_name=city_name,
                months=months,
            )
            save_city_output_atomic(out_file, city_data)
            print(
                f"[{index}/{total}] {city_name} tamamlandı "
                f"({len(city_data['vakitler'])} gün)",
                flush=True,
            )


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Süleymaniye Takvimi Ramazan ayları toplu scraper'ı (il merkezi)."
    )
    parser.add_argument(
        "--output-dir",
        default="raw",
        help="İl JSON dosyalarının kaydedileceği klasör (varsayılan: raw)",
    )
    parser.add_argument(
        "--il",
        action="append",
        default=None,
        help="Yalnızca belirtilen illeri çeker, birden fazla kez verilebilir",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Tamamlanmış dosyaları da yeniden çeker",
    )

    args = parser.parse_args()

    try:
        run_bulk_scrape(
            output_dir=Path(args.output_dir),
            cities_filter=args.il,
            force=args.force,
        )
        return 0
    except KeyboardInterrupt:
        print("\nDurduruldu. Tamamlanan iller kaydedildi.", file=sys.stderr)
        return 130
    except Exception as exc:
        print(f"Hata: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
