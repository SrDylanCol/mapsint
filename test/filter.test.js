import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/filter.js';

const { filterPhotos, inputToDate } = globalThis.MapsPhotoDates;

const photos = [
  { id: 'old', type: 'photo', taken: 20190627, uploaded: 20250101, contributor: 'Ana Pérez' },
  { id: 'new', type: 'photo', taken: 20250320, uploaded: 20250326, contributor: 'Luis' },
  { id: 'video', type: 'video', taken: 20240223, uploaded: 20240224, contributor: 'Luis' },
  { id: 'undated', type: 'photo', taken: null, uploaded: 20230101, contributor: '' },
];
const run = (filters) => {
  const result = filterPhotos(photos, { basis: 'taken', from: null, to: null, type: 'all', contributor: '', sort: 'newest', ...filters });
  return { ids: result.photos.map((photo) => photo.id), undated: result.undated };
};

test('sorts by the selected date and keeps undated photos last', () => {
  assert.deepEqual(run({}).ids, ['new', 'video', 'old', 'undated']);
  assert.deepEqual(run({ sort: 'oldest' }).ids, ['old', 'video', 'new', 'undated']);
  assert.deepEqual(run({ basis: 'uploaded' }).ids, ['new', 'old', 'video', 'undated']);
});

test('includes both ends of the range', () => {
  assert.deepEqual(run({ from: 20190627, to: 20240223 }).ids, ['video', 'old']);
});

test('accepts an open range and counts the photos it cannot place', () => {
  assert.deepEqual(run({ from: 20240101 }), { ids: ['new', 'video'], undated: 1 });
  assert.deepEqual(run({ to: 20200101 }), { ids: ['old'], undated: 1 });
  assert.equal(run({}).undated, 0);
});

test('filters by media type and contributor, ignoring case and accents', () => {
  assert.deepEqual(run({ type: 'video' }).ids, ['video']);
  assert.deepEqual(run({ contributor: 'perez' }).ids, ['old']);
});

test('converts a date input value', () => {
  assert.equal(inputToDate('2024-02-23'), 20240223);
  assert.equal(inputToDate(''), null);
});
