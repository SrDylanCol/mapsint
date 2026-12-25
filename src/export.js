// Turns the photos on screen into a CSV file. Contributor names stay out: the
// file documents a place, not the people who photographed it.
(() => {
  const COLUMNS = ['photo_url', 'taken_date', 'taken_time', 'uploaded_date', 'latitude', 'longitude', 'exported_at'];

  const pad = (number) => String(number).padStart(2, '0');
  const isoDate = (date) =>
    date ? `${Math.floor(date / 10000)}-${pad(Math.floor(date / 100) % 100)}-${pad(date % 100)}` : '';
  const isoTime = (time) => (Number.isInteger(time) ? `${pad(Math.floor(time / 60))}:${pad(time % 60)}` : '');
  const timestamp = (date) => date.toISOString().replace(/\.\d+Z$/, 'Z');

  function cell(value) {
    const text = String(value ?? '');
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  }

  function toCsv(photos, { photoUrl, exportedAt }) {
    const rows = photos.map((photo) => [
      photoUrl(photo),
      isoDate(photo.taken),
      isoTime(photo.time),
      isoDate(photo.uploaded),
      photo.lat,
      photo.lng,
      timestamp(exportedAt),
    ]);
    return [COLUMNS, ...rows].map((row) => `${row.map(cell).join(',')}\r\n`).join('');
  }

  const exportFileName = (exportedAt) => `mapsint-${timestamp(exportedAt).replaceAll(':', '-')}.csv`;

  globalThis.Mapsint = Object.assign(globalThis.Mapsint ?? {}, { toCsv, exportFileName });
})();
