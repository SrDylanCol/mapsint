(() => {
  const normalize = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

  function filterPhotos(photos, { basis, from, to, type, contributor, sort }) {
    const name = normalize(contributor);
    const hasRange = from !== null || to !== null;
    let undated = 0;

    const matches = photos.filter((photo) => {
      if (type !== 'all' && photo.type !== type) return false;
      if (name && !normalize(photo.contributor).includes(name)) return false;
      if (!hasRange) return true;
      const date = photo[basis] ?? null;
      if (date === null) {
        undated += 1;
        return false;
      }
      return (from === null || date >= from) && (to === null || date <= to);
    });

    const direction = sort === 'oldest' ? 1 : -1;
    matches.sort((a, b) => {
      const first = a[basis] ?? null;
      const second = b[basis] ?? null;
      if (first === null || second === null) return (first === null) - (second === null);
      return (first - second) * direction;
    });
    return { photos: matches, undated };
  }

  function inputToDate(value) {
    return value ? Number(value.replaceAll('-', '')) : null;
  }

  globalThis.MapsPhotoDates = Object.assign(globalThis.MapsPhotoDates ?? {}, { filterPhotos, inputToDate });
})();
