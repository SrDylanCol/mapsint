import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/parser.js';
import { PLACE_ID, listResponse, metaResponse, photoEntry } from './fixtures.js';

const { parsePhotoList, parsePhotoMeta, parsePlaceId, buildMetaUrl, defaultMetaTemplate } = globalThis.Mapsint;

test('reads id, upload date, media type and image from the photo list', () => {
  const photos = parsePhotoList(
    listResponse([
      photoEntry({ id: 'A', uploaded: [2025, 9, 15, 18] }),
      photoEntry({ id: 'B', uploaded: [2020, 3, 8, 13], video: true }),
    ]),
  );
  assert.deepEqual(photos, [
    {
      id: 'A', type: 'photo', uploaded: 20250915, taken: undefined, time: undefined, contributor: '', panorama: false,
      image: 'https://lh3.googleusercontent.com/gps-cs-s/A', width: 3024, height: 4032, lat: 4.6, lng: -74.07,
    },
    {
      id: 'B', type: 'video', uploaded: 20200308, taken: undefined, time: undefined, contributor: '', panorama: false,
      image: 'https://lh3.googleusercontent.com/gps-cs-s/B', width: 3024, height: 4032, lat: 4.6, lng: -74.07,
    },
  ]);
});

test('returns no photos for empty or unrecognized list responses', () => {
  assert.deepEqual(parsePhotoList(listResponse(null)), []);
  assert.deepEqual(parsePhotoList('not json'), []);
  assert.deepEqual(parsePhotoList(")]}'\n\n10\n[broken\n"), []);
});

test('drops entries whose image is not hosted by Google', () => {
  const entry = photoEntry({ id: 'A', uploaded: [2025, 9, 15] });
  entry[6][0] = 'javascript:alert(1)';
  assert.deepEqual(parsePhotoList(listResponse([entry])), []);
});

test('reads taken and upload dates separately from the photo metadata', () => {
  const text = metaResponse({ id: 'A', taken: [2024, 2, 23], uploaded: [2025, 9, 15, 18], contributor: 'Ana' });
  assert.deepEqual(parsePhotoMeta(text), { id: 'A', taken: 20240223, uploaded: 20250915, contributor: 'Ana' });
});

test('reports a missing taken date as null', () => {
  const text = metaResponse({ id: 'A', taken: null, uploaded: [2025, 9, 15, 18], contributor: 'Ana' });
  assert.equal(parsePhotoMeta(text).taken, null);
  assert.equal(parsePhotoMeta('not json'), null);
});

test('finds the place id in an encoded request body', () => {
  assert.equal(parsePlaceId(`f.req=${encodeURIComponent(`[["hspqX","[\\"${PLACE_ID}\\"]"]]`)}`), PLACE_ID);
  assert.equal(parsePlaceId('f.req=%'), '');
});

test('builds a metadata URL for another photo from the one Maps used', () => {
  const template = 'https://www.google.com/maps/photometa/v1?hl=en&pb=!1m4!3m5!1m2!1e10!2sOLD!2m1!5s0x1%3A0x2!4m61';
  assert.equal(buildMetaUrl(template, 'NEW'), template.replace('OLD', 'NEW'));
  assert.equal(buildMetaUrl('https://www.google.com/maps/photometa/v1?pb=!1m4', 'NEW'), null);
  assert.equal(buildMetaUrl('https://evil.example/maps/photometa/v1?pb=!1e10!2sOLD!2m1', 'NEW'), null);
});

test('builds a metadata URL from the place id when Maps has not requested one', () => {
  const url = buildMetaUrl(defaultMetaTemplate(PLACE_ID), 'NEW');
  assert.match(url, /^https:\/\/www\.google\.com\/maps\/photometa\/v1\?/);
  assert.ok(url.includes('!1e10!2sNEW!2m1!5s0x8e3f99a6c60f7ccd%3A0xc18fcd6091a051ed!'));
  assert.equal(defaultMetaTemplate(''), '');
});
