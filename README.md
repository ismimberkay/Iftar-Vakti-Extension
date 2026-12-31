# Hilal

[![Version: v2.1.0](https://img.shields.io/badge/Version-v2.1.0-2563EB?style=flat-square)](https://github.com/ismimberkay/hilal/releases/latest)
[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?style=flat-square)](#installation)
[![Offline Data](https://img.shields.io/badge/S%C3%BCleymaniye-81%20Provinces%20(2026--2031)-2ea44f?style=flat-square)](#data-sources)
[![Tests](https://img.shields.io/badge/tests-37%20passing-brightgreen?style=flat-square)](#tests)
[![License: MIT](https://img.shields.io/badge/License-MIT-475569?style=flat-square)](LICENSE)

<p align="center">
  <a href="https://berkaymanci.cloud/"><img src="https://img.shields.io/badge/WEB-berkaymanci.cloud-0F172A?style=for-the-badge&labelColor=1E293B" alt="berkaymanci.cloud" /></a>
  <a href="mailto:contact@berkaymanci.cloud"><img src="https://img.shields.io/badge/MAIL-contact%40berkaymanci.cloud-2563EB?style=for-the-badge&labelColor=1E293B" alt="contact@berkaymanci.cloud" /></a>
</p>

**A Chrome New Tab extension with live iftar, sahur, and daily prayer time countdowns—working completely offline during Ramadan across all 81 Turkish provinces.**

Most prayer-time extensions rely on flaky remote scrapers or cluttered ad-filled pages. **Hilal** turns every new tab into a clean, fast countdown backed by bundled offline **Süleymaniye** datasets (`2026–2031`) and cached **Diyanet** (AlAdhan API) prayer times year-round.

> **Quick Install:** Download [`hilal-v2.1.0.zip`](https://github.com/ismimberkay/hilal/releases/latest) from Releases, extract it, and load it via `chrome://extensions` → **Developer mode** → **Load unpacked**.

**Live Web Preview:** [https://ismimberkay.github.io/hilal/](https://ismimberkay.github.io/hilal/) — preview the countdown directly in your browser, or install it as a Chrome New Tab extension.

---

## Quick Navigation

**For Users:** [Installation](#installation) · [Features](#features) · [Data Sources](#data-sources) · [Permissions & Privacy](#permissions--privacy) · [Roadmap](#roadmap)

**For Developers:** [Manual Verification Checklist](#manual-verification-checklist) · [Data Pipeline](#data-pipeline-maintenance-only) · [Tests](#tests) · [Project Structure](#project-structure) · [License](#license)

---

## Why This Extension?

* **100% offline during Ramadan:** Bundled Süleymaniye JSON datasets cover all **81 Turkish provinces across 6 Ramadan years (`2026–2031`)** with zero network requests.
* **Year-round automatic fallback:** For dates outside the bundled Süleymaniye dataset, when Süleymaniye is active, the extension seamlessly falls back to the **Diyanet** method so the next-prayer countdown never stops working.
* **Lightweight & private:** Pure vanilla HTML/CSS/JS on Chrome Manifest V3; preferences, cache, and manual entries stay strictly in `chrome.storage.local` (or `localStorage` in the browser preview).

---

## Installation

1. Download `hilal-v2.1.0.zip` from the [Latest Release](https://github.com/ismimberkay/hilal/releases/latest) (or clone this repository) and extract it to a permanent folder.
2. Open `chrome://extensions` in Google Chrome (or Edge / Brave).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the extracted repository folder.
5. Open a new tab.

> After making local code changes, click the **Reload** icon on `chrome://extensions` and open a new tab.

---

## Features

| Area | Capability |
| :--- | :--- |
| **Live Countdown** | Real-time countdown to iftar and sahur/imsak year-round (including seher and imsak stages when Süleymaniye data is active). |
| **Daily Prayer Table** | Full daily prayer schedule displayed directly beneath the countdown on every new tab. |
| **Dual Calendar Switcher** | Top-right toggle between **Süleymaniye** (offline Ramadan dataset) and **Diyanet** (AlAdhan API with local caching), including a first-selection info modal. |
| **Automatic Fallback** | For dates outside bundled Süleymaniye coverage, Süleymaniye mode automatically falls back to Diyanet times with a clear status indicator. |
| **Toolbar Badge** | During Ramadan, shows remaining time to the next iftar (`2s` for ≥1h, minutes for <1h, highlighted in the last 15 minutes) with a Turkish tooltip; outside Ramadan, shows days remaining until the next Ramadan (`45g`, tooltip `"Ramazan'a 45 gün"`). Clicking opens a new tab. |
| **Themes** | **Koyu** (default dark navy), **Açık** (warm off-white), and **Sistem** (`prefers-color-scheme`), applied without flash on load. |
| **Automatic Location** | Optional one-shot or automatic province detection via `navigator.geolocation` mapped offline to the nearest of the 81 Turkish provinces. |
| **Daily Verse (Günün Ayeti)** | Deterministic daily Turkish Quran verse from bundled offline QuranEnc data (toggleable, default ON). |
| **Special Days & Hijri Date** | Displays the Hijri date and subtle themed greetings on Kandil nights, Kadir Gecesi, Ramadan start, Eid (Bayram), Hicri Yılbaşı, and Aşure (2026–2031 offline table, toggleable, default ON). |
| **Ramadan Day Counter** | Quiet single-line Ramadan progress indicator during Ramadan (toggleable, default ON). |
| **Qibla Direction** | Offline great-circle Qibla bearing and minimal compass for the active province (toggleable, default OFF). |
| **Imsakiye Drawer** | Monthly or full-Ramadan schedule drawer with today highlighted, past days dimmed, and print-friendly layout (toggleable, default ON). |
| **Settings & Manual Entry** | Switch themes, toggle every optional feature live without reload, switch cities across all 81 Turkish provinces, clear cached API data, or import/enter custom schedules. |
| **Zero-Tracking Architecture** | No analytics, no ads, no accounts—built with vanilla JavaScript and Manifest V3. |

---

## Data Sources

| Source | Coverage | Network Usage |
| :--- | :--- | :--- |
| **Süleymaniye (Bundled)** | 81 Turkish provinces, 6 Ramadan seasons: `1447` (Feb–Mar 2026) through `1452` (Dec 2030 – Jan 2031) | **Offline** (zero network calls) |
| **Diyanet Method (AlAdhan API)** | Year-round monthly prayer times | Fetched once per month from `api.aladhan.com` and cached locally |
| **Daily Verse (QuranEnc)** | Bundled Turkish Quran verses (`turkish_shaban`, Şaban Piriş, v1.1.0) | **Offline** (zero network calls) |
| **Special Days (Diyanet)** | Bundled religious days (`2026–2031`, with `Intl` `islamic-umalqura` fallback for late 2030/2031 Ramadan starts) | **Offline** (zero network calls) |

> **Note:** Bundled Süleymaniye data covers 6 Ramadan seasons from 2026 (`1447`) through Dec 2030–Jan 2031 (`1452`, stored across `data/suleymaniye/2026`–`2031`). It does **not** include December 2031 (Ramadan `1453`, Dec 2031–Jan 2032) and will need to be extended before December 2031.

* **QuranEnc Attribution:** Daily verse translations are sourced unaltered from [QuranEnc.com](https://quranenc.com) (*Şaban Piriş*, key `turkish_shaban`, version `1.1.0`).
* **Bundled Fonts (SIL Open Font License 1.1):** **Manrope** (500/700/800), **Cormorant Garamond** (600 italic), and **Amiri** (700) are bundled locally under `css/fonts/` via Fontsource (zero runtime CDN requests); OFL license files are included in `css/fonts/`.

---

## Permissions & Privacy

| Permission | Purpose |
| :--- | :--- |
| `storage` | Stores user preferences, feature toggles, Diyanet API cache, and manual entries in `chrome.storage.local` |
| `alarms` | Periodically refreshes the toolbar iftar countdown badge every minute in the background service worker (offline cache/bundle only) |
| `geolocation` | Used only when the user enables **Konumu otomatik algıla** or clicks **Konumumu bul**, mapped offline to the nearest of the 81 Turkish provinces without sending coordinates to any server |
| `https://api.aladhan.com/*` | Fetches monthly prayer times when using the Diyanet method |

* Bundled Süleymaniye, QuranEnc, special-days, and province coordinate datasets work completely offline and require no network access.
* No personal data or browsing history is collected or transmitted.

---

## Roadmap

* **Worldwide city support is coming** (Tüm dünya şehirleri) — expanding beyond Turkey's 81 provinces.

---

## Manual Verification Checklist

* Opening a new tab displays the main countdown and daily prayer times table below it.
* Selecting **Süleymaniye** from the top-right switcher shows an info modal on first selection.
* With **Süleymaniye** selected on a date outside the bundled dataset, the status line falls back to Diyanet automatically.
* With **Süleymaniye** selected during Ramadan (`2026–2031`), the countdown runs entirely offline with zero network requests.
* With **Diyanet** selected, the first load queries `api.aladhan.com` and subsequent loads read from cache.
* Changing the city or clearing the cache in **Settings** updates the countdown immediately.

---

## Data Pipeline (Maintenance Only)

<details>
<summary><strong>Regenerate Bundled Süleymaniye Dataset</strong></summary>

The `tools/` directory is for dataset maintenance only and is not needed at runtime:

```bash
cd tools
python bulk_scrape.py --output-dir raw
node convert-suleymaniye.js --input raw --out ..\data\suleymaniye
```

</details>

---

## Tests

`tests/*.test.html` runs via headless Edge (**37/37 passing** — 5/5 date-time, 6/6 countdown, 8/8 provider, 8/8 settings, 10/10 features), alongside `tests/suleymaniye-index.test.js` (**passing**).

---

## Project Structure

<details>
<summary><strong>View Folder Layout</strong></summary>

```text
hilal/
├── manifest.json             # Chrome Manifest V3 definition
├── index.html                # New Tab page
├── favicon.svg               # SVG favicon
├── css/
│   ├── fonts/                # Bundled woff2 fonts (Manrope, Cormorant Garamond, Amiri) + OFL licenses
│   ├── themes.css            # @font-face, Dark/Light & special-day theme tokens
│   ├── base.css              # Reset, layout, selectors, countdown & prayer table
│   └── components.css        # Settings, toggles, festive animations, verse & imsakiye
├── icons/                    # Extension toolbar icons (16, 32, 48, 128 PNG)
├── data/
│   ├── suleymaniye/          # Bundled offline datasets (2026–2031, 81 provinces)
│   ├── quran/tr-verses.json  # Bundled QuranEnc Turkish verses (offline)
│   └── special-days.json     # Bundled 2026–2031 religious days (offline)
├── src/
│   ├── background/           # MV3 service worker (background.js) & badge formatting (badge.js)
│   ├── features/             # daily-verse, special-days, festive-bg, ramadan-counter, qibla, imsakiye, location
│   ├── providers/            # Süleymaniye & Diyanet providers
│   ├── settings/             # Settings, import, and manual entry controllers
│   ├── theme-boot.js         # Synchronous pre-paint theme loader
│   ├── theme.js              # Theme switching & localStorage mirror
│   ├── main.js               # Entry point
│   ├── countdown.js          # Countdown logic
│   ├── prayer-renderer.js    # Daily schedule rendering
│   ├── cities.js             # 81 provinces with coordinates
│   ├── date-time.js          # Date/time & Hijri formatting helpers
│   ├── state.js / storage.js # State & chrome.storage.local wrapper
│   └── validation.js         # Input validation
├── tests/                    # Browser & index tests (37 browser tests)
├── tools/                    # Offline dataset scraper, converter & QuranEnc fetcher
└── LICENSE
```

</details>

---

## License

MIT — see [LICENSE](LICENSE).
