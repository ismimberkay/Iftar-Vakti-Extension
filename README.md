# Iftar Vakti Extension

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4)](#installation)
[![Offline Data](https://img.shields.io/badge/S%C3%BCleymaniye-81%20Provinces%20(2026--2031)-2ea44f)](#data-sources)
[![Tests](https://img.shields.io/badge/tests-27%20passing-brightgreen)](#tests)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

<p align="center">
  <a href="https://berkaymanci.cloud/"><img src="https://img.shields.io/badge/WEB-berkaymanci.cloud-0F172A?style=for-the-badge&labelColor=1E293B" alt="berkaymanci.cloud" /></a>
  <a href="mailto:contact@berkaymanci.cloud"><img src="https://img.shields.io/badge/MAIL-contact%40berkaymanci.cloud-2563EB?style=for-the-badge&labelColor=1E293B" alt="contact@berkaymanci.cloud" /></a>
</p>

**A Chrome New Tab extension with live iftar, sahur, and daily prayer time countdowns—working completely offline during Ramadan across all 81 Turkish provinces.**

Most prayer-time extensions rely on flaky remote scrapers or cluttered ad-filled pages. **Iftar Vakti Extension** turns every new tab into a clean, fast countdown backed by bundled offline **Süleymaniye** datasets (`2026–2031`) and cached **Diyanet** (AlAdhan API) prayer times year-round.

> **Quick Install:** Clone or [download the repository ZIP](https://github.com/ismimberkay/Iftar-Vakti-Extension/archive/refs/heads/main.zip), extract it, and load it via `chrome://extensions` → **Developer mode** → **Load unpacked**.

**Live Web Preview:** [https://ismimberkay.github.io/Iftar-Vakti-Extension/](https://ismimberkay.github.io/Iftar-Vakti-Extension/) — preview the countdown directly in your browser, or install it as a Chrome New Tab extension.

---

## Quick Navigation

**For Users:** [Installation](#installation) · [Features](#features) · [Data Sources](#data-sources) · [Permissions & Privacy](#permissions--privacy)

**For Developers:** [Manual Verification Checklist](#manual-verification-checklist) · [Data Pipeline](#data-pipeline-maintenance-only) · [Tests](#tests) · [Project Structure](#project-structure) · [License](#license)

---

## Why This Extension?

* **100% offline during Ramadan:** Bundled Süleymaniye JSON datasets cover all **81 Turkish provinces across 6 Ramadan years (`2026–2031`)** with zero network requests.
* **Year-round automatic fallback:** Outside Ramadan, when Süleymaniye is active, the extension seamlessly falls back to the **Diyanet** method so the next-prayer countdown never stops working.
* **Lightweight & private:** Pure vanilla HTML/CSS/JS on Chrome Manifest V3; preferences, cache, and manual entries stay strictly in `chrome.storage.local` (or `localStorage` in the browser preview).

---

## Installation

1. Clone this repository or click **Code → Download ZIP** and extract it to a permanent folder.
2. Open `chrome://extensions` in Google Chrome (or Edge / Brave).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the extracted repository folder.
5. Open a new tab.

> After making local code changes, click the **Reload** icon on `chrome://extensions` and open a new tab.

---

## Features

| Area | Capability |
| :--- | :--- |
| **Live Countdown** | Real-time countdown to iftar and sahur during Ramadan, and to the next prayer time throughout the rest of the year. |
| **Daily Prayer Table** | Full daily prayer schedule displayed directly beneath the countdown on every new tab. |
| **Dual Calendar Switcher** | Top-right toggle between **Süleymaniye** (offline Ramadan dataset) and **Diyanet** (AlAdhan API with local caching), including a first-selection info modal. |
| **Automatic Fallback** | Outside Ramadan, Süleymaniye mode automatically falls back to Diyanet times with a clear status indicator. |
| **Settings & Manual Entry** | Switch cities across all 81 Turkish provinces, clear cached API data, or import/enter custom schedules. |
| **Zero-Tracking Architecture** | No analytics, no ads, no accounts—built with vanilla JavaScript and Manifest V3. |

---

## Data Sources

| Source | Coverage | Network Usage |
| :--- | :--- | :--- |
| **Süleymaniye (Bundled)** | 81 Turkish provinces, Ramadan `2026–2031` | **Offline** (zero network calls) |
| **Diyanet Method (AlAdhan API)** | Year-round monthly prayer times | Fetched once per month from `api.aladhan.com` and cached locally |

---

## Permissions & Privacy

| Permission | Purpose |
| :--- | :--- |
| `storage` | Stores user preferences, Diyanet API cache, and manual entries in `chrome.storage.local` |
| `https://api.aladhan.com/*` | Fetches monthly prayer times when using the Diyanet method |

* Bundled Süleymaniye data works completely offline and requires no network access.
* No personal data or browsing history is collected or transmitted.

---

## Manual Verification Checklist

* Opening a new tab displays the main countdown and daily prayer times table below it.
* Selecting **Süleymaniye** from the top-right switcher shows an info modal on first selection.
* With **Süleymaniye** selected outside Ramadan, the status line falls back to Diyanet automatically.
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

`tests/*.test.html` runs via headless Edge (**27/27 passing**), alongside `tests/suleymaniye-index.test.js`.

---

## Project Structure

<details>
<summary><strong>View Folder Layout</strong></summary>

```text
Iftar-Vakti-Extension/
├── manifest.json             # Chrome Manifest V3 definition
├── index.html                # New Tab page
├── styles.css                # Styling
├── data/suleymaniye/         # Bundled offline datasets (2026–2031, 81 provinces)
├── src/
│   ├── providers/            # Süleymaniye & Diyanet providers
│   ├── settings/             # Settings, import, and manual entry controllers
│   ├── main.js               # Entry point
│   ├── countdown.js          # Countdown logic
│   ├── prayer-renderer.js    # Daily schedule rendering
│   ├── cities.js             # Province list
│   ├── date-time.js          # Date/time helpers
│   ├── state.js / storage.js # State & chrome.storage.local wrapper
│   └── validation.js         # Input validation
├── tests/                    # Browser & index tests (27 passing)
├── tools/                    # Offline dataset scraper & converter
└── LICENSE
```

</details>

---

## License

MIT — see [LICENSE](LICENSE).
