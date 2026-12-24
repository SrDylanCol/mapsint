// Reads the capture time from the EXIF block of a JPEG, and nothing else.
// The time is what the camera clock showed, in minutes since midnight.
(() => {
  const EXIF_HEADER = 'Exif\0\0';
  const EXIF_POINTER = 0x8769;
  const DATE_TIME_ORIGINAL = 0x9003;

  const ascii = (view, start, length) =>
    String.fromCharCode(...new Uint8Array(view.buffer, view.byteOffset + start, length));

  function findExif(view) {
    if (view.getUint16(0) !== 0xffd8) return null;
    let offset = 2;
    while (view.getUint8(offset) === 0xff && view.getUint8(offset + 1) !== 0xda) {
      const start = offset + 4;
      const length = view.getUint16(offset + 2) - 2;
      if (view.getUint8(offset + 1) === 0xe1 && ascii(view, start, EXIF_HEADER.length) === EXIF_HEADER) {
        return new DataView(view.buffer, view.byteOffset + start + EXIF_HEADER.length, length - EXIF_HEADER.length);
      }
      offset = start + length;
    }
    return null;
  }

  function findEntry(tiff, directory, tag, littleEndian) {
    const count = tiff.getUint16(directory, littleEndian);
    for (let i = 0; i < count; i += 1) {
      const entry = directory + 2 + i * 12;
      if (tiff.getUint16(entry, littleEndian) === tag) return tiff.getUint32(entry + 8, littleEndian);
    }
    return null;
  }

  function parseTime(text) {
    const [, year, hours, minutes] = text.match(/^(\d{4}):\d\d:\d\d (\d\d):(\d\d):\d\d$/)?.map(Number) ?? [];
    return year > 0 && hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
  }

  function readCaptureTime(bytes) {
    try {
      const tiff = findExif(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength));
      if (!tiff) return null;
      const littleEndian = tiff.getUint16(0) === 0x4949;
      const directory = findEntry(tiff, tiff.getUint32(4, littleEndian), EXIF_POINTER, littleEndian);
      const text = directory && findEntry(tiff, directory, DATE_TIME_ORIGINAL, littleEndian);
      return text ? parseTime(ascii(tiff, text, 19)) : null;
    } catch (error) {
      // Offsets that point outside the data mean a damaged or truncated block.
      if (error instanceof RangeError) return null;
      throw error;
    }
  }

  globalThis.MapsPhotoDates = Object.assign(globalThis.MapsPhotoDates ?? {}, { readCaptureTime });
})();
