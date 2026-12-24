// Synthetic data that keeps the array positions observed in Google Maps responses.

export const PLACE_ID = '0x8e3f99a6c60f7ccd:0xc18fcd6091a051ed';

export function photoEntry({ id, uploaded, video = false }) {
  const entry = new Array(22).fill(null);
  entry[0] = id;
  entry[1] = 10;
  entry[6] = [`https://lh3.googleusercontent.com/gps-cs-s/${id}=w203-h270-k-no`, '', [3024, 4032], [203, 100]];
  entry[8] = [[3, -74.07, 4.6], [0, 90], [3024, 4032], 75];
  entry[21] = [
    null,
    [10, id],
    [10, video ? 4 : 3, [4032, 3024]],
    null,
    null,
    null,
    [2, null, null, null, null, null, null, null, uploaded],
  ];
  return entry;
}

export function listResponse(entries) {
  const payload = JSON.stringify([entries, 201, null, 'token']);
  const envelope = JSON.stringify([['wrb.fr', 'hspqX', payload, null, null, null, 'generic'], ['di', 65]]);
  return `)]}'\n\n${envelope.length}\n${envelope}\n26\n[["e",4,null,null,1061]]\n`;
}

export function metaResponse({ id, taken, uploaded, contributor }) {
  const details = [2, 1, null, null, null, null, null, taken, uploaded];
  const attribution = [null, [[[contributor], '//maps.google.com/maps/contrib/1']]];
  return `)]}'\n${JSON.stringify([[], [[[1], [10, id], [10, 3, [4032, 3024]], null, attribution, null, details]]])}`;
}
