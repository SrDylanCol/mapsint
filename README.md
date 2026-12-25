<p align="center">
  <img src="docs/logo.png" alt="MAPSINT: OSINT for Google Maps" width="200">
</p>

# MAPSINT

Google Maps does not let you search a place's photos by date. This browser extension adds that: find photos by when they were taken or uploaded, by time of day, weekday or month, by media type and by contributor.

## Install

The extension is not in the browser stores yet, so load it from this folder.

**Chrome, Chromium and similar browsers**

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select this folder.
3. Reload any Google Maps tab that was already open.

**Firefox 140 or later**

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and select `manifest.json`.
3. Reload any open Google Maps tab. Firefox removes the add-on when it restarts.

## Use

1. Sign in to Google Maps. Without an account, Maps shows only a few photos.
2. Open a place and click its main photo.
3. Click **Photo dates** at the top right. The number is how many photos are loaded.
4. Click **Load more photos** to load the rest of the gallery.
5. Set the filters. Click a result to open the photo in Maps.
6. Click **Export CSV** to save the results to a file.

### Filters

A photo must match every filter you set. **Clear filters** resets them all.

| Filter | What it does |
|--------|--------------|
| **Date** | Chooses the date used by **Order**, **From** and **To**: taken or uploaded |
| **Order** | Newest or oldest first |
| **From**, **To** | Date range, both days included. Either one can be empty |
| **Time taken** | Day (6:00–17:59), night (18:00–5:59) or custom hours, which can cross midnight |
| **Day taken** | Weekdays, weekend or one day of the week |
| **Month taken** | One month, in any year |
| **Type** | Photos or videos |
| **Contributor** | Part of the name, ignoring case and accents |

### Examples

| To find | Set |
|---------|-----|
| How a viewpoint looks at night | **Time taken**: Night |
| How busy a place gets on Saturday mornings | **Day taken**: Saturday. **Time taken**: Custom, 08:00 to 12:00 |
| What a park looks like in October | **Month taken**: October |
| Whether a restaurant changed recently | **Date**: Taken. **From**: a recent date |

### Export

**Export CSV** saves the photos that match the filters, in the order shown. It first loads any missing dates and times, so an empty cell means the value is unknown.

| Column | Content |
|--------|---------|
| `photo_url` | Link to the photo in Google Maps |
| `taken_date`, `taken_time` | When it was taken. The time is what the camera clock showed |
| `uploaded_date` | When it was uploaded |
| `latitude`, `longitude` | Location that Google Maps gives for the photo. It is often the place's, not the exact spot |
| `exported_at` | When you exported it, in UTC |

Contributor names are left out on purpose.

## Limits

- Filters and exports include only loaded photos.
- Some photos have no taken date or time. A filter that needs the missing value hides them, and the panel shows how many.
- A taken date without a time is less reliable. It is often the same as the upload date, probably because Google has no capture date for the photo.
- Times are what the camera clock showed. Day and night use fixed hours, not the actual sunrise and sunset.
- The data comes from undocumented Google Maps responses. If Google changes them, the extension can stop working until it is updated.

## Privacy

The extension sends requests only to Google. It has no servers or analytics, and the data disappears when you close or reload the tab, except the files you export. See the [privacy policy](PRIVACY.md).

## How it works

1. Maps requests the photo list, and the extension reads a copy of the response. The list includes upload dates.
2. The extension requests each photo's details from Google Maps to get the taken date and contributor.
3. When you filter by time or export, it downloads a small thumbnail of each photo, usually about 3 KB, and reads the capture time stored inside (EXIF).
4. It filters and sorts the photos in the open tab.

Steps 2 and 3 run a few requests at a time and stop at the first failure. **Try again** resumes them.

| File | Responsibility |
|------|----------------|
| `src/page-hook.js` | Copies the photo responses Maps receives, without changing them |
| `src/parser.js` | Translates Google's format. If Google changes it, fix it here |
| `src/exif.js` | Reads the capture time from a thumbnail |
| `src/filter.js` | Filters and sorts |
| `src/export.js` | Creates the CSV file |
| `src/meta-loader.js` | Queues the requests for details and thumbnails |
| `src/maps-gallery.js` | Opens photos and scrolls the Maps gallery |
| `src/panel.js` | Interface |
| `src/content.js` | Connects the parts |

## Development

There is no build step or dependency to install. After changing the code, reload the extension and then the Google Maps tab.

```bash
npm test         # unit tests, needs Node.js
npm run package  # creates dist/mapsint.zip for both stores, needs zip
```

## License

Copyright (C) 2026 Dylan Ospina. Licensed under the [GNU General Public License v3.0](LICENSE): you can use, change and share the code, but if you distribute a modified version, you must publish its source under the same license.
