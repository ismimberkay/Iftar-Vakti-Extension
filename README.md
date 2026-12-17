# Iftar Vakti Extension

A Chrome New Tab extension (Manifest V3) providing a live countdown to iftar and sahur during Ramadan, and to the next prayer time throughout the rest of the year.

Supports two data sources:
- **Süleymaniye:** Bundled offline dataset covering 81 Turkish provinces across 6 Ramadan years (`2026–2031`).
- **Diyanet method:** Monthly prayer times fetched from the AlAdhan API with local caching.

## Installation

1. Clone or download this repository.
2. Open `chrome://extensions` in Google Chrome.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the repository folder.
5. Open a new tab.

After making code changes, click the reload icon on `chrome://extensions` and open a new tab.

## Manual Verification Checklist

- Opening a new tab displays the main countdown and the daily prayer times table below it.
- Selecting **Süleymaniye** from the top-right calendar switcher shows an info modal on first selection.
- With **Süleymaniye** selected outside Ramadan, the status line falls back to the Diyanet method automatically so the countdown continues working.
- With **Süleymaniye** selected during Ramadan (`2026–2031`), the countdown runs entirely offline with zero network requests.
- With **Diyanet** selected, the first load queries `api.aladhan.com` and subsequent loads read from cache.
- Changing the city or clearing the cache in **Settings** immediately updates the countdown.

## Data Pipeline (Maintenance Only)

To regenerate or update the bundled Süleymaniye dataset:

```bash
cd tools
python bulk_scrape.py --output-dir raw
node convert-suleymaniye.js --input raw --out ..\data\suleymaniye
```

The `tools/` directory is for maintenance only and is not needed at runtime.

## Tests

`tests/*.test.html` runs via headless Edge (27/27 passing).

## Permissions

| Permission | Purpose |
| --- | --- |
| `storage` | User preferences, Diyanet API cache, and manual entries |
| `https://api.aladhan.com/*` | Monthly prayer times (Diyanet method) |

Bundled Süleymaniye data works offline and requires no network permissions.

## Privacy

Preferences, cached prayer times, and manual entries are stored locally in `chrome.storage.local`. No personal data is transmitted to external servers.

## License

MIT — see [LICENSE](LICENSE).
