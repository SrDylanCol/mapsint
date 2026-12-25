(() => {
  const app = globalThis.Mapsint;
  const photos = new Map();
  let placeId = '';
  let metaTemplate = '';
  let error = '';
  let loadingMore = false;
  let exporting = false;
  let renderQueued = false;

  const loader = app.createMetaLoader({
    async load(id) {
      const url = app.buildMetaUrl(metaTemplate, id);
      if (!url) throw new Error('unsupported metadata URL');
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const meta = app.parsePhotoMeta(await response.text());
      if (meta?.id !== id) throw new Error('unexpected response');
      return meta;
    },
    onLoaded: applyMeta,
    onError(cause) {
      error = `Google Maps stopped returning photo details (${cause.message}).`;
      scheduleRender();
    },
  });

  const timeLoader = app.createMetaLoader({
    async load(id) {
      const photo = photos.get(id);
      // The smallest thumbnails already carry the capture time.
      const response = await fetch(`${photo.image}=w64-h64-n-k-no`);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return app.readCaptureTime(new Uint8Array(await response.arrayBuffer()));
    },
    onLoaded(id, time) {
      const photo = photos.get(id);
      if (photo) photo.time = time;
      scheduleRender();
    },
    onError(cause) {
      error = `Google stopped returning photo times (${cause.message}).`;
      scheduleRender();
    },
  });

  const panel = app.createPanel({
    onToggle: update,
    onChange: update,
    onLoadMore: toggleLoadMore,
    onExport() {
      exporting = !exporting;
      scheduleRender();
    },
    onRetry() {
      error = '';
      loader.retry();
      timeLoader.retry();
      scheduleRender();
    },
    onOpenPhoto: app.gallery.openInGallery,
    photoUrl: app.gallery.photoUrl,
  });

  function applyMeta(id, meta) {
    const photo = photos.get(id);
    if (!photo) return;
    photo.taken = meta.taken;
    photo.uploaded ??= meta.uploaded;
    photo.contributor = meta.contributor;
    scheduleRender();
  }

  function addPhotos({ text, body }) {
    const found = app.parsePhotoList(text);
    if (found.length === 0) return;
    const place = app.parsePlaceId(body);
    if (place && place !== placeId) {
      placeId = place;
      metaTemplate ||= app.defaultMetaTemplate(place);
      photos.clear();
      loader.reset();
      timeLoader.reset();
      panel.clear();
      error = '';
      loadingMore = false;
      exporting = false;
    }
    for (const photo of found) if (!photos.has(photo.id)) photos.set(photo.id, photo);
    update();
  }

  function rememberMeta({ text, url }) {
    if (app.buildMetaUrl(url, 'id')) metaTemplate = url;
    const meta = app.parsePhotoMeta(text);
    if (meta) applyMeta(meta.id, meta);
    update();
  }

  async function toggleLoadMore() {
    if (loadingMore) {
      loadingMore = false;
      scheduleRender();
      return;
    }
    loadingMore = true;
    scheduleRender();
    const place = placeId;
    await app.gallery.loadMore({
      count: () => photos.size,
      isCancelled: () => !loadingMore || place !== placeId,
    });
    if (place === placeId) loadingMore = false;
    scheduleRender();
  }

  function requestMeta(list) {
    if (metaTemplate) loader.enqueue(list.filter((photo) => photo.taken === undefined).map((photo) => photo.id));
  }

  function requestTimes(list) {
    timeLoader.enqueue(list.filter((photo) => photo.time === undefined).map((photo) => photo.id));
  }

  // Waits for the missing dates and times, so an empty cell means unknown and
  // not just that the value was never requested.
  function continueExport(list) {
    if (error) {
      exporting = false;
      return;
    }
    requestMeta(list);
    requestTimes(list);
    if (loader.pending() > 0 || timeLoader.pending() > 0) return;
    exporting = false;
    if (list.length === 0) return;
    const exportedAt = new Date();
    const csv = app.toCsv(list, { photoUrl: app.gallery.photoUrl, exportedAt });
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    Object.assign(document.createElement('a'), { href: url, download: app.exportFileName(exportedAt) }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function update() {
    const form = panel.readForm();
    const needsMeta =
      form.basis === 'taken' || form.contributor.trim() !== '' || form.weekday !== 'any' || form.month !== 'any';
    if (panel.isOpen() && needsMeta) requestMeta([...photos.values()]);
    if (panel.isOpen() && app.timeRange(form)) requestTimes([...photos.values()]);
    scheduleRender();
  }

  function describeNotice({ undated, untimed }) {
    if (error) return error;
    const all = [...photos.values()];
    if (all.every((photo) => photo.uploaded === null)) {
      return 'No dates found. Google Maps may have changed its data format.';
    }
    const pending = Math.max(loader.pending(), timeLoader.pending());
    if (pending > 0) return `Loading details for ${pending} photos…`;
    if (!metaTemplate) return 'Open any photo in the gallery to load the dates photos were taken.';
    return [
      undated > 0 ? `${undated} photos without this date are hidden.` : '',
      untimed > 0 ? `${untimed} photos without a known time are hidden.` : '',
    ].join(' ').trim();
  }

  function render() {
    renderQueued = false;
    panel.host.hidden = photos.size === 0 || !(app.gallery.isOpen() || panel.isOpen());
    if (panel.host.hidden) return;
    const form = panel.readForm();
    const result = app.filterPhotos([...photos.values()], {
      ...form,
      from: app.inputToDate(form.from),
      to: app.inputToDate(form.to),
      time: app.timeRange(form),
    });
    if (exporting) continueExport(result.photos);
    panel.render({
      total: photos.size,
      photos: result.photos,
      basis: form.basis,
      summary: `${result.photos.length} of ${photos.size} loaded photos`,
      notice: describeNotice(result),
      canRetry: error !== '',
      loadingMore,
      exporting,
    });
  }

  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    setTimeout(render, 100);
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || event.data?.source !== 'mapsint') return;
    if (event.data.kind === 'list') addPhotos(event.data);
    if (event.data.kind === 'meta') rememberMeta(event.data);
  });

  document.addEventListener('DOMContentLoaded', () => {
    panel.host.hidden = true;
    document.documentElement.append(panel.host);
    // Maps navigates without reloading, so the button follows the gallery.
    setInterval(() => {
      if (photos.size > 0) render();
    }, 1000);
  });
})();
