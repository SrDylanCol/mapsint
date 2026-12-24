import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/exif.js';
import { thumbnail } from './fixtures.js';

const { readCaptureTime } = globalThis.MapsPhotoDates;

test('reads the capture time in minutes from a thumbnail, in both byte orders', () => {
  assert.equal(readCaptureTime(thumbnail('2025:03:03 13:17:58')), 13 * 60 + 17);
  assert.equal(readCaptureTime(thumbnail('2025:03:03 00:05:00', { littleEndian: false })), 5);
});

test('returns null when the photo has no usable time', () => {
  assert.equal(readCaptureTime(thumbnail('0000:00:00 00:00:00')), null);
  assert.equal(readCaptureTime(thumbnail('    :  :     :  :  ')), null);
  assert.equal(readCaptureTime(thumbnail('2025:03:03 25:00:00')), null);
  assert.equal(readCaptureTime(Uint8Array.of(0xff, 0xd8, 0xff, 0xdb, 0, 4, 0, 0)), null);
  assert.equal(readCaptureTime(Uint8Array.of(0x89, 0x50, 0x4e, 0x47)), null);
  assert.equal(readCaptureTime(new Uint8Array()), null);
});

test('returns null for truncated data instead of failing', () => {
  const bytes = thumbnail('2025:03:03 13:17:58');
  const end = bytes.length - 4;
  for (let length = 0; length < end; length += 1) assert.equal(readCaptureTime(bytes.slice(0, length)), null);
});
