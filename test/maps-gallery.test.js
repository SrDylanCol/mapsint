import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/parser.js';
import '../src/maps-gallery.js';
import { listResponse, photoEntry } from './fixtures.js';

const { parsePhotoList, gallery } = globalThis.Mapsint;
const link = (options) => gallery.photoUrl(parsePhotoList(listResponse([photoEntry({ id: 'A', uploaded: [2025, 9, 15], ...options })]))[0]);

test('links to a photo and to a video in the flat viewer', () => {
  const start = 'https://www.google.com/maps/@4.6,-74.07,3a,75y,90t/data=!3m8!1e2!3m6!1sA!2e10!3e12!6s';
  assert.ok(link({}).startsWith(start));
  assert.ok(link({ video: true }).startsWith(start));
});

test('links to a 360 photo in the panorama viewer', () => {
  assert.ok(link({ panorama: true }).startsWith('https://www.google.com/maps/@4.6,-74.07,3a,75y,90t/data=!3m8!1e1!3m6!1sA!2e10!3e11!6s'));
});
