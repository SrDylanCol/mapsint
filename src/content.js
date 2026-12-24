(() => {
  const app = globalThis.MapsPhotoDates;
  const photos = new Map();
  let placeId = '';
  let metaTemplate = '';
  let error = '';
  let loadingMore = false;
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

  const panel = app.createPanel({
    onToggle: update,
    onChange: update,
    onLoadMore: toggleLoadMore,
    onRetry() {
      error = '';
      loader.retry();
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
      panel.clear();
      error = '';
      loadingMore = false;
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

  function update() {
    const { basis, contributor } = panel.readForm();
    const needsMeta = basis === 'taken' || contributor.trim() !== '';
    if (panel.isOpen() && needsMeta && metaTemplate) {
      loader.enqueue([...photos.values()].filter((photo) => photo.taken === undefined).map((photo) => photo.id));
    }
    scheduleRender();
  }

  function describeNotice(undated) {
    if (error) return error;
    const all = [...photos.values()];
    if (all.every((photo) => photo.uploaded === null)) {
      return 'No dates found. Google Maps may have changed its data format.';
    }
    if (loader.pending() > 0) return `Loading details for ${loader.pending()} photos…`;
    if (!metaTemplate) return 'Open any photo in the gallery to load the dates photos were taken.';
    return undated > 0 ? `${undated} photos without this date are hidden.` : '';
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
    });
    panel.render({
      total: photos.size,
      photos: result.photos,
      basis: form.basis,
      summary: `${result.photos.length} of ${photos.size} loaded photos`,
      notice: describeNotice(result.undated),
      canRetry: error !== '',
      loadingMore,
    });
  }

  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    setTimeout(render, 100);
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window || event.data?.source !== 'maps-photo-dates') return;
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
