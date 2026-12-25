// Translates Google Maps' undocumented responses into plain photo objects.
// Every array position that depends on Google's format lives in this file.
// Dates are integers (YYYYMMDD) so they compare without time zone conversions.
(() => {
  const IMAGE_HOST = /^https:\/\/lh\d\.googleusercontent\.com\//;
  const META_PREFIX = 'https://www.google.com/maps/photometa/';
  const MEDIA_PANORAMA = 2;
  const MEDIA_VIDEO = 4;
  // Request options copied from the URL Maps uses for its own photo viewer.
  const META_OPTIONS =
    '!4m61!1e1!1e2!1e3!1e4!1e5!1e6!1e8!1e12!1e17!2m1!1e1!4m1!1i48!5m1!1e1!5m1!1e2!6m1!1e1!6m1!1e2!9m36' +
    '!1m3!1e2!2b1!3e2!1m3!1e2!2b0!3e3!1m3!1e3!2b1!3e2!1m3!1e3!2b0!3e3!1m3!1e8!2b0!3e3!1m3!1e1!2b0!3e3' +
    '!1m3!1e4!2b0!3e3!1m3!1e10!2b1!3e2!1m3!1e10!2b0!3e3!11m2!3m1!4b1';

  function toDate(parts) {
    if (!Array.isArray(parts)) return null;
    const [year, month, day] = parts;
    if (![year, month, day].every(Number.isInteger)) return null;
    return year * 10000 + month * 100 + day;
  }

  function parseJson(text) {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  function parsePhoto(entry) {
    const id = entry?.[0];
    const url = entry?.[6]?.[0];
    if (typeof id !== 'string' || typeof url !== 'string' || !IMAGE_HOST.test(url)) return null;
    const [width, height] = entry[6][2] ?? [];
    const [, lng, lat] = entry[8]?.[0] ?? [];
    return {
      id,
      type: entry[21]?.[2]?.[1] === MEDIA_VIDEO ? 'video' : 'photo',
      panorama: entry[21]?.[2]?.[1] === MEDIA_PANORAMA,
      uploaded: toDate(entry[21]?.[6]?.[8]),
      // undefined: not requested yet. null: Google has no taken date.
      taken: undefined,
      // Minutes since midnight, with the same undefined and null meanings.
      time: undefined,
      contributor: '',
      image: url.split('=')[0],
      width,
      height,
      lat,
      lng,
    };
  }

  function parsePhotoList(text) {
    const photos = [];
    for (const line of text.split('\n')) {
      if (!line.includes('"hspqX"')) continue;
      const envelope = parseJson(line);
      if (!Array.isArray(envelope)) continue;
      for (const message of envelope) {
        if (message?.[1] !== 'hspqX' || typeof message[2] !== 'string') continue;
        const entries = parseJson(message[2])?.[0];
        if (Array.isArray(entries)) photos.push(...entries.map(parsePhoto).filter(Boolean));
      }
    }
    return photos;
  }

  function parsePhotoMeta(text) {
    const photo = parseJson(text.replace(/^\)\]\}'\s*/, ''))?.[1]?.[0];
    const id = photo?.[1]?.[1];
    if (typeof id !== 'string') return null;
    return {
      id,
      taken: toDate(photo[6]?.[7]),
      uploaded: toDate(photo[6]?.[8]),
      contributor: photo[4]?.[1]?.[0]?.[0]?.[0] ?? '',
    };
  }

  function parsePlaceId(body) {
    try {
      return decodeURIComponent(body).match(/0x[0-9a-f]+:0x[0-9a-f]+/)?.[0] ?? '';
    } catch {
      return '';
    }
  }

  function buildMetaUrl(template, id) {
    const photoId = /(!1e10!2s)[^!]+/;
    if (!template.startsWith(META_PREFIX) || !photoId.test(template)) return null;
    return template.replace(photoId, (_, prefix) => prefix + encodeURIComponent(id));
  }

  function defaultMetaTemplate(placeId) {
    if (!placeId) return '';
    const place = encodeURIComponent(placeId);
    return `${META_PREFIX}v1?pb=!1m4!1smaps_sv.tactile!11m2!2m1!1b1!2m2!1sen!2sus!3m5!1m2!1e10!2sID!2m1!5s${place}${META_OPTIONS}`;
  }

  globalThis.Mapsint = Object.assign(globalThis.Mapsint ?? {}, {
    parsePhotoList,
    parsePhotoMeta,
    parsePlaceId,
    buildMetaUrl,
    defaultMetaTemplate,
  });
})();
