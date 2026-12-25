// Interacts with the photo gallery rendered by Google Maps.
(() => {
  const TILE = '[data-photo-index]';
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function findScroller() {
    let element = document.querySelector(TILE)?.parentElement;
    while (element) {
      if (/auto|scroll/.test(getComputedStyle(element).overflowY)) return element;
      element = element.parentElement;
    }
    return null;
  }

  function openInGallery(photo) {
    for (const tile of document.querySelectorAll(TILE)) {
      const image = tile.querySelector('[style*="background-image"]');
      if (image?.style.backgroundImage.includes(`${photo.image}=`)) {
        tile.click();
        return true;
      }
    }
    return false;
  }

  // Scrolls so Maps requests more photos, until `count` stops growing.
  async function loadMore({ count, isCancelled }) {
    let idleRounds = 0;
    while (idleRounds < 3 && !isCancelled()) {
      const scroller = findScroller();
      if (!scroller) return;
      const before = count();
      scroller.scrollTop = scroller.scrollHeight;
      await wait(1200);
      idleRounds = count() > before ? 0 : idleRounds + 1;
    }
  }

  function photoUrl({ id, panorama, image, width, height, lat, lng }) {
    const source = encodeURIComponent(`${image}=w203-h270-k-no`);
    // The flat viewer shows a 360 photo as distorted tiles.
    const [view, kind] = panorama ? [1, 11] : [2, 12];
    return `https://www.google.com/maps/@${lat},${lng},3a,75y,90t/data=!3m8!1e${view}!3m6!1s${encodeURIComponent(id)}!2e10!3e${kind}!6s${source}!7i${width}!8i${height}`;
  }

  globalThis.Mapsint = Object.assign(globalThis.Mapsint ?? {}, {
    gallery: { isOpen: () => document.querySelector(TILE) !== null, openInGallery, loadMore, photoUrl },
  });
})();
