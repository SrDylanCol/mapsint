# Maps Photo Dates

Browser extension that filters the photos of a Google Maps place by the date they were taken or uploaded, by media type and by contributor.

## Quick path

Chrome and other Chromium browsers:

1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select this folder.
3. Reload Google Maps, open a place and click its main photo.
4. Click **Photo dates** at the top right.

Firefox 140 or later: open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and select `manifest.json`. Firefox removes it on restart.

Sign in to Google Maps to see the full gallery. Signed-out visitors get a limited view with few photos.

## How it works

| File | Responsibility |
|------|----------------|
| `src/page-hook.js` | Copies the photo responses Maps receives, without changing them |
| `src/parser.js` | Translates Google's format. If Google changes it, fix it here |
| `src/filter.js` | Filters and sorts |
| `src/meta-loader.js` | Requests taken dates slowly and stops at the first failure |
| `src/maps-gallery.js` | Opens photos and scrolls the Maps gallery |
| `src/panel.js` | Interface |
| `src/content.js` | Connects the parts |

## Limits

- Filters apply only to loaded photos. **Load more photos** scrolls the gallery to load the rest.
- Taken dates need one request to Google Maps per photo. Upload dates need none.
- Some photos may have no taken date. They are hidden while a date range is active.
- The data comes from undocumented Google Maps responses, which can change without notice.

The extension only contacts Google. See the [privacy policy](PRIVACY.md).

## Development

```bash
npm test         # unit tests
npm run package  # creates dist/maps-photo-dates.zip for both stores
```
