// Runs in the page context. Forwards copies of the photo responses Maps already
// receives; it never changes a request or a response.
(() => {
  const isPhotoList = (url) => url.includes('/batchexecute') && url.includes('hspqX');
  const isPhotoMeta = (url) => url.includes('/maps/photometa/');
  const forward = (message) =>
    window.postMessage({ source: 'maps-photo-dates', ...message }, window.location.origin);

  const originalFetch = window.fetch;
  window.fetch = function (input, init) {
    const response = Reflect.apply(originalFetch, this, arguments);
    const url = String(input?.url ?? input);
    if (isPhotoList(url)) {
      const body = String(init?.body ?? '');
      response
        .then((result) => result.clone().text())
        .then((text) => forward({ kind: 'list', text, body }))
        .catch(() => {});
    }
    return response;
  };

  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    if (isPhotoMeta(String(url))) {
      this.addEventListener('load', () => {
        if (this.responseType !== '' && this.responseType !== 'text') return;
        forward({ kind: 'meta', text: this.responseText, url: new URL(url, window.location.href).href });
      });
    }
    return Reflect.apply(originalOpen, this, arguments);
  };
})();
