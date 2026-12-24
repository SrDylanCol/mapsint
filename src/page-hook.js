// Runs in the page context. Forwards copies of the photo responses Maps already
// receives; it never changes a request or a response.
(() => {
  const isPhotoList = (url) => url.includes('/batchexecute') && url.includes('hspqX');
  const isPhotoMeta = (url) => url.includes('/maps/photometa/');
  const forward = (message) =>
    window.postMessage({ source: 'maps-photo-dates', ...message }, window.location.origin);

  const originalFetch = window.fetch;
  window.fetch = function (input, init) {
    if (!isPhotoList(String(input?.url ?? input))) return Reflect.apply(originalFetch, this, arguments);
    // Maps sends a Request object, whose body must be copied before it is used.
    const body = init?.body === undefined && input instanceof Request ? input.clone().text() : String(init?.body ?? '');
    const response = Reflect.apply(originalFetch, this, arguments);
    const text = response.then((result) => result.clone().text());
    Promise.all([text, body])
      .then(([responseText, requestBody]) => forward({ kind: 'list', text: responseText, body: requestBody }))
      .catch(() => {});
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
