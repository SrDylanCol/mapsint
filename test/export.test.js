import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/export.js';

const { toCsv, exportFileName } = globalThis.Mapsint;

const HEADER = 'photo_url,taken_date,taken_time,uploaded_date,latitude,longitude,exported_at';
const exportedAt = new Date('2026-12-24T15:04:05.678Z');
const photoUrl = (photo) => `https://maps.example/@1,2/${photo.id}`;
const lines = (photos) => toCsv(photos, { photoUrl, exportedAt }).split('\r\n');

test('writes one row per photo, in the order shown', () => {
  assert.deepEqual(
    lines([
      { id: 'B', taken: 20240223, time: 9 * 60 + 5, uploaded: 20250915, lat: 4.6, lng: -74.07, contributor: 'Ana' },
      { id: 'A', taken: 20190701, time: 0, uploaded: 20190702, lat: 0, lng: 0, contributor: 'Luis' },
    ]),
    [
      HEADER,
      '"https://maps.example/@1,2/B",2024-02-23,09:05,2025-09-15,4.6,-74.07,2026-12-24T15:04:05Z',
      '"https://maps.example/@1,2/A",2019-07-01,00:00,2019-07-02,0,0,2026-12-24T15:04:05Z',
      '',
    ],
  );
});

test('leaves unknown values empty', () => {
  assert.equal(
    lines([{ id: 'A', taken: null, time: null, uploaded: null, lat: undefined, lng: undefined }])[1],
    '"https://maps.example/@1,2/A",,,,,,2026-12-24T15:04:05Z',
  );
});

test('leaves contributor names out', () => {
  assert.ok(!toCsv([{ id: 'A', contributor: 'Ana Pérez' }], { photoUrl, exportedAt }).includes('Ana'));
});

test('names the file after the export time, without characters Windows rejects', () => {
  assert.equal(exportFileName(exportedAt), 'mapsint-2026-12-24T15-04-05Z.csv');
});
