(() => {
  const normalize = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

  // Hours that count as day; the rest is night.
  const DAY = { from: 6 * 60, to: 18 * 60 - 1 };
  const NIGHT = { from: 18 * 60, to: 6 * 60 - 1 };

  // A range that starts later than it ends crosses midnight.
  const inTimeRange = (time, { from, to }) =>
    from <= to ? time >= from && time <= to : time >= from || time <= to;

  function matchesWeekday(date, weekday) {
    if (weekday === 'any') return true;
    const day = new Date(Date.UTC(Math.floor(date / 10000), (Math.floor(date / 100) % 100) - 1, date % 100)).getUTCDay();
    const isWeekend = day === 0 || day === 6;
    if (weekday === 'weekend') return isWeekend;
    if (weekday === 'weekdays') return !isWeekend;
    return day === Number(weekday);
  }

  const matchesMonth = (date, month) => month === 'any' || Math.floor(date / 100) % 100 === Number(month);

  function filterPhotos(
    photos,
    { basis, from, to, type, contributor, sort, time = null, weekday = 'any', month = 'any' },
  ) {
    const name = normalize(contributor);
    const hasRange = from !== null || to !== null;
    const hasTakenDay = weekday !== 'any' || month !== 'any';
    let undated = 0;
    let untimed = 0;

    const matches = photos.filter((photo) => {
      if (type !== 'all' && photo.type !== type) return false;
      if (name && !normalize(photo.contributor).includes(name)) return false;
      const date = photo[basis] ?? null;
      const taken = photo.taken ?? null;
      if ((hasRange && date === null) || (hasTakenDay && taken === null)) {
        undated += 1;
        return false;
      }
      if (hasRange && ((from !== null && date < from) || (to !== null && date > to))) return false;
      if (hasTakenDay && !(matchesWeekday(taken, weekday) && matchesMonth(taken, month))) return false;
      if (time === null) return true;
      const captured = photo.time ?? null;
      if (captured === null) {
        untimed += 1;
        return false;
      }
      return inTimeRange(captured, time);
    });

    const direction = sort === 'oldest' ? 1 : -1;
    matches.sort((a, b) => {
      const first = a[basis] ?? null;
      const second = b[basis] ?? null;
      if (first === null || second === null) return (first === null) - (second === null);
      return (first - second) * direction;
    });
    return { photos: matches, undated, untimed };
  }

  function inputToDate(value) {
    return value ? Number(value.replaceAll('-', '')) : null;
  }

  function inputToMinutes(value) {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
  }

  function timeRange({ time, timeFrom, timeTo }) {
    if (time === 'day') return DAY;
    if (time === 'night') return NIGHT;
    if (time !== 'custom' || (!timeFrom && !timeTo)) return null;
    return { from: inputToMinutes(timeFrom || '00:00'), to: inputToMinutes(timeTo || '23:59') };
  }

  globalThis.MapsPhotoDates = Object.assign(globalThis.MapsPhotoDates ?? {}, { filterPhotos, inputToDate, timeRange });
})();
