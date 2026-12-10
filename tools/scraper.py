"""
Süleymaniye Takvimi Namaz Vakitleri Scraper
-------------------------------------------
https://www.suleymaniyetakvimi.com/ sitesinin arka plan REST API
endpoint'lerini doğrudan sorgulayarak belirtilen ülke, şehir, ilçe,
ay ve yıl için aylık namaz vakitlerini çeker ve `vakitler.json`
dosyasına kaydeder.
"""

import argparse
import json
import sys
import time
import unicodedata
from pathlib import Path
from typing import Any, Dict, List, Optional

import requests
from hijridate import Gregorian

# Site tarafından kullanılan arka plan API taban adresi (js/site.js -> Parameters.BaseUrl)
API_BASE_URL = "https://api.suleymaniyetakvimi.com/api"

# İstekler arası varsayılan rate-limit bekleme süresi (saniye)
DEFAULT_DELAY_SECONDS = 0.5

# Gerçekçi tarayıcı User-Agent ve CORS başlıkları
DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, text/javascript, */*; q=0.01",
    "Accept-Language": "tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7",
    "Origin": "https://www.suleymaniyetakvimi.com",
    "Referer": "https://www.suleymaniyetakvimi.com/",
}

# Türkçe büyük/küçük harf dönüşüm tablosu (Python'daki 'İ'.lower() -> 'i̇' sorununu önler)
_TR_LOWER_MAP = str.maketrans({
    "İ": "i",
    "I": "ı",
    "Ş": "ş",
    "Ğ": "ğ",
    "Ü": "ü",
    "Ö": "ö",
    "Ç": "ç",
})

# Türkçe karakterleri ASCII karşılıklarına indirgeyen yedek dönüşüm tablosu
_TR_ASCII_MAP = str.maketrans({
    "ı": "i",
    "ş": "s",
    "ğ": "g",
    "ü": "u",
    "ö": "o",
    "ç": "c",
})


# Türkçe ülke adları için yaygın ISO kod eşlemeleri (API ülke adları çoğunlukla İngilizce olduğu için)
_TR_COUNTRY_ALIASES = {
    "turkiye": "TR",
    "almanya": "DE",
    "fransa": "FR",
    "hollanda": "NL",
    "belcika": "BE",
    "avusturya": "AT",
    "isvicre": "CH",
    "ingiltere": "GB",
    "birlesik krallik": "GB",
    "amerika": "US",
    "abd": "US",
    "azerbaycan": "AZ",
    "suudi arabistan": "SA",
    "bosna hersek": "BA",
    "kuzey kibris": "CY",
    "kibris": "CY",
}


def normalize_turkish(text: str, ascii_fold: bool = False) -> str:
    """Türkçe karakter duyarlı normalizasyon yapar."""
    cleaned = unicodedata.normalize("NFC", text.strip())
    cleaned = cleaned.translate(_TR_LOWER_MAP).lower()
    if ascii_fold:
        cleaned = cleaned.translate(_TR_ASCII_MAP)
    return " ".join(cleaned.split())


def parse_prayer_day(day: Dict[str, Any]) -> Dict[str, str]:
    """API'den dönen tek günlük veriyi çıktı JSON şemasına dönüştürür."""
    raw_dt = str(day.get("dateTime", ""))
    tarih = raw_dt.split("T")[0] if "T" in raw_dt else raw_dt[:10]

    # Miladi tarihten Hicri tarih hesapla (YYYY-AA-GG)
    hicri_tarih = ""
    if tarih:
        try:
            hicri_tarih = Gregorian.fromisoformat(tarih).to_hijri().isoformat()
        except (ValueError, OverflowError):
            hicri_tarih = ""

    return {
        "tarih": tarih,
        "hicri_tarih": hicri_tarih,
        "seher": str(day.get("dawnTime", "")),
        "imsak": str(day.get("fajrBeginTime", "")),
        "sabah_sonu": str(day.get("fajrEndTime", "")),
        "ogle": str(day.get("duhrTime", "")),
        "ikindi": str(day.get("asrTime", "")),
        "aksam": str(day.get("magrib", "")),
        "yatsi": str(day.get("ishaBeginTime", "")),
        "yatsi_sonu": str(day.get("ishaEndTime", "")),
    }


def match_location_item(
    items: List[Dict[str, Any]],
    query: str,
    label: str,
) -> Dict[str, Any]:
    """
    API'den dönen konum listesinde (code, name) Türkçe karakter duyarlı
    eşleştirme yapar. Önce birebir Türkçe küçük harf, ardından ASCII-katlamalı
    eşleşme ve son olarak kod (code) eşleşmesi dener.
    """
    if not items:
        raise ValueError(f"{label} listesi API'den boş döndü.")

    q_tr = normalize_turkish(query, ascii_fold=False)
    q_ascii = normalize_turkish(query, ascii_fold=True)

    # 0. Yaygın Türkçe ülke adı takma adları (ör. 'Almanya' -> 'DE')
    if label == "Ülke" and q_ascii in _TR_COUNTRY_ALIASES:
        alias_code = _TR_COUNTRY_ALIASES[q_ascii].lower()
        for item in items:
            if str(item.get("code", "")).strip().lower() == alias_code:
                return item

    # 1. Doğrudan kod eşleşmesi (ör. 'TR' veya '34')
    for item in items:
        if str(item.get("code", "")).strip().lower() == q_tr:
            return item

    # 2. Türkçe karakter duyarlı tam isim eşleşmesi
    for item in items:
        if normalize_turkish(str(item.get("name", "")), ascii_fold=False) == q_tr:
            return item

    # 3. Türkçe -> ASCII katlamalı tam isim eşleşmesi (ör. 'istanbul' -> 'İSTANBUL')
    for item in items:
        if normalize_turkish(str(item.get("name", "")), ascii_fold=True) == q_ascii:
            return item

    # 4. Kısmi eşleşme (ör. ülke veya ilçe adının başında geçmesi)
    partial_matches = [
        item
        for item in items
        if q_ascii in normalize_turkish(str(item.get("name", "")), ascii_fold=True)
    ]
    if len(partial_matches) == 1:
        return partial_matches[0]

    sample = ", ".join(str(x.get("name", "")) for x in items[:8])
    raise ValueError(
        f"'{query}' için {label} eşleşmesi bulunamadı. Örnek değerler: {sample}..."
    )


class SuleymaniyeTakvimiScraper:
    """Süleymaniye Takvimi API istemcisi (tekil requests.Session kullanır)."""

    def __init__(self, delay: float = DEFAULT_DELAY_SECONDS, timeout: int = 15) -> None:
        self.delay = max(0.0, delay)
        self.timeout = timeout
        self.session = requests.Session()
        self.session.headers.update(DEFAULT_HEADERS)

    def __enter__(self) -> "SuleymaniyeTakvimiScraper":
        return self

    def __exit__(self, exc_type: Any, exc_val: Any, exc_tb: Any) -> None:
        self.close()

    def close(self) -> None:
        """Açık HTTP oturumunu kapatır."""
        self.session.close()

    def _get_json(self, endpoint: str, params: Optional[Dict[str, Any]] = None) -> Any:
        """Rate-limit gecikmesi ve hata yönetimi ile GET JSON isteği atar."""
        url = f"{API_BASE_URL}{endpoint}"
        try:
            response = self.session.get(url, params=params, timeout=self.timeout)
            response.raise_for_status()
            return response.json()
        except requests.exceptions.Timeout as exc:
            raise RuntimeError(f"İstek zaman aşımına uğradı ({url}): {exc}") from exc
        except requests.exceptions.HTTPError as exc:
            raise RuntimeError(
                f"HTTP hatası ({response.status_code}) - {url}: {exc}"
            ) from exc
        except requests.exceptions.RequestException as exc:
            raise RuntimeError(f"Ağ bağlantı hatası ({url}): {exc}") from exc
        except ValueError as exc:
            raise RuntimeError(f"Geçersiz JSON yanıtı ({url}): {exc}") from exc
        finally:
            if self.delay > 0:
                time.sleep(self.delay)

    def get_countries(self) -> List[Dict[str, Any]]:
        """Tüm ülkeleri getirir."""
        return self._get_json("/Location/CountryList")

    def get_cities(self, country_code: str) -> List[Dict[str, Any]]:
        """Ülke koduna göre şehirleri getirir."""
        return self._get_json("/Location/CityList", params={"countryCode": country_code})

    def get_districts(self, city_code: str) -> List[Dict[str, Any]]:
        """Şehir koduna göre ilçeleri getirir (yalnızca TR için doludur)."""
        return self._get_json("/Location/DistrictList", params={"cityCode": city_code})

    def get_region_coordinates(
        self, country_code: str, city_code: str, district_code: str = ""
    ) -> Dict[str, Any]:
        """Seçilen konumun enlem/boylam ve saat dilimi bilgisini getirir."""
        return self._get_json(
            "/TimeCalculation/TimeCalculateByRegion",
            params={
                "countryCode": country_code,
                "cityCode": city_code,
                "districtCode": district_code,
            },
        )

    def get_monthly_times(
        self, latitude: float, longitude: float, ay: int, yil: int
    ) -> List[Dict[str, Any]]:
        """Koordinat, ay ve yıla göre aylık namaz vakitlerini getirir."""
        return self._get_json(
            "/TimeCalculation/TimeCalculateByMonth",
            params={
                "latitude": latitude,
                "longitude": longitude,
                "monthId": ay,
                "year": yil,
            },
        )

    def fetch_prayer_times(
        self, ulke: str, sehir: str, ilce: str, ay: int, yil: int
    ) -> Dict[str, Any]:
        """
        Verilen konum ve tarih parametreleri için namaz vakitlerini çeker
        ve istenen JSON şemasına dönüştürür.
        """
        if not 1 <= ay <= 12:
            raise ValueError(f"Geçersiz ay değeri: {ay}. 1-12 arasında olmalıdır.")
        if not 1900 <= yil <= 2100:
            raise ValueError(f"Geçersiz yıl değeri: {yil}.")

        # 1. Ülke ID (code) eşleme
        countries = self.get_countries()
        country = match_location_item(countries, ulke, "Ülke")
        country_code = str(country["code"])
        country_name = str(country["name"])

        # 2. Şehir ID (code) eşleme
        cities = self.get_cities(country_code)
        city = match_location_item(cities, sehir, "Şehir")
        city_code = str(city["code"])
        city_name = str(city["name"])

        # 3. İlçe ID (code) eşleme: Yurt dışı konumlarda veya ilçe boşsa DistrictList atlanır
        district_code = ""
        district_name = ""
        if country_code.upper() == "TR" and ilce.strip():
            districts = self.get_districts(city_code)
            district = match_location_item(districts, ilce, "İlçe")
            district_code = str(district["code"])
            district_name = str(district["name"])

        # 4. Konum koordinatlarını al
        region_info = self.get_region_coordinates(country_code, city_code, district_code)
        latitude = region_info.get("latitude")
        longitude = region_info.get("longitude")
        if latitude is None or longitude is None:
            raise RuntimeError("Konum için enlem/boylam bilgisi alınamadı.")

        # 5. Aylık vakit tablosunu çek
        raw_days = self.get_monthly_times(latitude, longitude, ay, yil)

        # 6. İstenen JSON şemasına dönüştür
        vakitler = [parse_prayer_day(day) for day in raw_days]

        return {
            "konum": {
                "ulke": country_name,
                "sehir": city_name,
                "ilce": district_name,
            },
            "vakitler": vakitler,
        }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Süleymaniye Takvimi aylık namaz vakitleri scraper'ı."
    )
    parser.add_argument("--ulke", default="Türkiye", help="Ülke adı veya kodu (örn: Türkiye, TR)")
    parser.add_argument("--sehir", default="İstanbul", help="Şehir adı (örn: İstanbul)")
    parser.add_argument("--ilce", default="Fatih", help="İlçe adı (TR için, örn: Fatih)")
    parser.add_argument("--ay", type=int, default=12, help="Ay numarası (1-12)")
    parser.add_argument("--yil", type=int, default=2026, help="Yıl (örn: 2026)")
    parser.add_argument(
        "--cikti",
        default="vakitler.json",
        help="Çıktı JSON dosya yolu (varsayılan: vakitler.json)",
    )
    parser.add_argument(
        "--gecikme",
        type=float,
        default=DEFAULT_DELAY_SECONDS,
        help="İstekler arası bekleme süresi (saniye)",
    )

    args = parser.parse_args()

    try:
        with SuleymaniyeTakvimiScraper(delay=args.gecikme) as scraper:
            result = scraper.fetch_prayer_times(
                ulke=args.ulke,
                sehir=args.sehir,
                ilce=args.ilce,
                ay=args.ay,
                yil=args.yil,
            )

        output_path = Path(args.cikti)
        output_path.write_text(
            json.dumps(result, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        print(
            f"Başarılı: {result['konum']['ulke']} / {result['konum']['sehir']} / "
            f"{result['konum']['ilce']} için {len(result['vakitler'])} günlük vakit "
            f"'{output_path.resolve()}' dosyasına kaydedildi."
        )
        return 0
    except Exception as exc:
        print(f"Hata: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
