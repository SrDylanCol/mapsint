(() => {
  const STYLES = `
    :host { all: initial; position: fixed; inset: 0; z-index: 2147483000; pointer-events: none;
      font: 14px/1.4 Roboto, Arial, sans-serif; color-scheme: light dark;
      --surface: light-dark(#fff, #202124); --text: light-dark(#202124, #e8eaed);
      --muted: light-dark(#5f6368, #9aa0a6); --line: light-dark(#dadce0, #3c4043);
      --accent: light-dark(#0b57d0, #a8c7fa); --on-accent: light-dark(#fff, #062e6f); }
    :host([hidden]) { display: none; }
    * { box-sizing: border-box; }
    [hidden] { display: none !important; }
    button, input, select { font: inherit; color: inherit; }
    button { cursor: pointer; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .toggle, .panel { pointer-events: auto; position: absolute; box-shadow: 0 2px 8px #0006; }
    .toggle { right: 16px; top: 80px; padding: 10px 16px; border: 0; border-radius: 20px;
      background: var(--accent); color: var(--on-accent); font-weight: 500; }
    .panel { right: 16px; top: 72px; bottom: 32px; width: min(360px, calc(100vw - 32px)); display: flex;
      flex-direction: column; border-radius: 12px; overflow: hidden; background: var(--surface); color: var(--text); }
    header { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px 4px; }
    h2 { margin: 0; font-size: 16px; font-weight: 500; }
    .close { width: 32px; height: 32px; border: 0; border-radius: 50%; background: none; font-size: 20px; line-height: 1; }
    form { display: grid; grid-template-columns: repeat(6, 1fr); gap: 8px; padding: 8px 16px 12px; border-bottom: 1px solid var(--line); }
    form > * { grid-column: span 3; }
    form > .third { grid-column: span 2; }
    form > .custom { display: none; }
    form:has(option[value="custom"]:checked) > .custom { display: grid; }
    label { display: grid; gap: 2px; min-width: 0; font-size: 12px; color: var(--muted); }
    input, select { width: 100%; height: 34px; padding: 0 8px; border: 1px solid var(--line); border-radius: 6px;
      background: var(--surface); color: var(--text); font-size: 14px; }
    .action { height: 34px; padding: 0 12px; border: 1px solid var(--line); border-radius: 17px;
      background: none; color: var(--accent); font-weight: 500; }
    .status { padding: 8px 16px; font-size: 12px; color: var(--muted); }
    .status p { margin: 0; }
    .status { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .status .export { flex: none; margin: 0; }
    .action:disabled { opacity: .5; cursor: default; }
    .status .action { margin-top: 6px; }
    .grid { flex: 1; min-height: 0; overflow-y: auto; margin: 0; padding: 0 16px 16px; list-style: none;
      display: grid; grid-template-columns: 1fr 1fr; gap: 12px 8px; align-content: start; }
    .grid a { display: block; color: inherit; text-decoration: none; }
    .thumb { position: relative; }
    .thumb img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 8px; background: var(--line); }
    .badge { position: absolute; right: 6px; bottom: 6px; padding: 1px 6px; border-radius: 4px; background: #000b; color: #fff; font-size: 11px; }
    .date { margin-top: 4px; font-weight: 500; }
    .detail { font-size: 12px; color: var(--muted); overflow-wrap: anywhere; }
  `;

  function element(tag, properties = {}, children = []) {
    const node = Object.assign(document.createElement(tag), properties);
    node.append(...children);
    return node;
  }

  function select(name, options) {
    return element('select', { name }, options.map(([value, text]) => element('option', { value, textContent: text })));
  }

  const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
    'October', 'November', 'December'];
  const TIMES = [['any', 'Any'], ['day', 'Day'], ['night', 'Night'], ['custom', 'Custom']];

  const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
  const formatTime = (minutes) => timeFormat.format(new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60));

  const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  function formatDate(date) {
    return dateFormat.format(new Date(Math.floor(date / 10000), (Math.floor(date / 100) % 100) - 1, date % 100));
  }

  function describeDate(label, date) {
    if (date === undefined) return `${label}: loading…`;
    return date === null ? `${label}: unknown` : `${label}: ${formatDate(date)}`;
  }

  function createPanel({ onToggle, onChange, onLoadMore, onExport, onRetry, onOpenPhoto, photoUrl }) {
    const host = element('div');
    const root = host.attachShadow({ mode: 'open' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(STYLES);
    root.adoptedStyleSheets = [sheet];

    const toggle = element('button', { type: 'button', className: 'toggle' });
    const close = element('button', { type: 'button', className: 'close', textContent: '×', ariaLabel: 'Close' });
    const loadMore = element('button', { type: 'button', className: 'action' });
    const retry = element('button', { type: 'button', className: 'action', textContent: 'Try again' });
    const reset = element('button', { type: 'reset', className: 'action', textContent: 'Clear filters' });
    const exportCsv = element('button', { type: 'button', className: 'action export' });
    const summary = element('p', { role: 'status' });
    const notice = element('p');
    const grid = element('ul', { className: 'grid' });
    const form = element('form', {}, [
      element('label', {}, ['Date', select('basis', [['taken', 'Taken'], ['uploaded', 'Uploaded']])]),
      element('label', {}, ['Order', select('sort', [['newest', 'Newest first'], ['oldest', 'Oldest first']])]),
      element('label', {}, ['From', element('input', { type: 'date', name: 'from' })]),
      element('label', {}, ['To', element('input', { type: 'date', name: 'to' })]),
      element('label', { className: 'third', title: 'Day is 6:00–17:59. Night is 18:00–5:59.' }, ['Time taken', select('time', TIMES)]),
      element('label', { className: 'third' }, ['Day taken', select('weekday', [
        ['any', 'Any'], ['weekdays', 'Weekdays'], ['weekend', 'Weekend'], ...WEEKDAYS.map((name, i) => [i, name]),
      ])]),
      element('label', { className: 'third' }, ['Month taken', select('month', [
        ['any', 'Any'], ...MONTHS.map((name, i) => [i + 1, name]),
      ])]),
      element('label', { className: 'custom' }, ['From time', element('input', { type: 'time', name: 'timeFrom' })]),
      element('label', { className: 'custom' }, ['To time', element('input', { type: 'time', name: 'timeTo' })]),
      element('label', {}, ['Type', select('type', [['all', 'All'], ['photo', 'Photos'], ['video', 'Videos']])]),
      element('label', {}, ['Contributor', element('input', { type: 'search', name: 'contributor', autocomplete: 'off' })]),
      reset,
      loadMore,
    ]);
    const panel = element('section', { className: 'panel', ariaLabel: 'Photo dates', hidden: true }, [
      element('header', {}, [element('h2', { textContent: 'Photo dates' }), close]),
      form,
      element('div', { className: 'status' }, [element('div', {}, [summary, notice, retry]), exportCsv]),
      grid,
    ]);
    root.append(toggle, panel);

    function setOpen(open) {
      panel.hidden = !open;
      toggle.hidden = open;
      (open ? form.elements.from : toggle).focus();
      onToggle(open);
    }

    toggle.addEventListener('click', () => setOpen(true));
    close.addEventListener('click', () => setOpen(false));
    form.addEventListener('submit', (event) => event.preventDefault());
    form.addEventListener('input', onChange);
    form.addEventListener('reset', () => setTimeout(onChange));
    loadMore.addEventListener('click', onLoadMore);
    retry.addEventListener('click', onRetry);
    exportCsv.addEventListener('click', onExport);
    // Maps binds global shortcuts, so typing here must not reach the page.
    for (const type of ['keydown', 'keyup', 'keypress']) {
      host.addEventListener(type, (event) => {
        event.stopPropagation();
        if (type === 'keydown' && event.key === 'Escape') setOpen(false);
      });
    }

    const cards = new Map();

    function card(photo, basis) {
      let entry = cards.get(photo.id);
      if (!entry) {
        const date = element('div', { className: 'date' });
        const other = element('div', { className: 'detail' });
        const contributor = element('div', { className: 'detail' });
        const thumb = element('div', { className: 'thumb' }, [
          element('img', { src: `${photo.image}=w320-h320-n-k-no`, loading: 'lazy', alt: '' }),
        ]);
        if (photo.type === 'video') thumb.append(element('span', { className: 'badge', textContent: 'Video' }));
        const link = element('a', { href: photoUrl(photo), target: '_blank', rel: 'noopener' }, [thumb, date, other, contributor]);
        link.addEventListener('click', (event) => {
          if (event.ctrlKey || event.metaKey || event.shiftKey) return;
          if (onOpenPhoto(photo)) event.preventDefault();
        });
        entry = { node: element('li', {}, [link]), date, other, contributor };
        cards.set(photo.id, entry);
      }
      const time = Number.isInteger(photo.time) ? `, ${formatTime(photo.time)}` : '';
      const taken = describeDate('Taken', photo.taken) + time;
      const uploaded = describeDate('Uploaded', photo.uploaded);
      entry.date.textContent = basis === 'taken' ? taken : uploaded;
      entry.other.textContent = basis === 'taken' ? uploaded : taken;
      entry.contributor.textContent = photo.contributor;
      return entry.node;
    }

    return {
      host,
      readForm: () => Object.fromEntries(new FormData(form)),
      isOpen: () => !panel.hidden,
      render({ total, photos, basis, summary: text, notice: noticeText, canRetry, loadingMore, exporting }) {
        toggle.textContent = `Photo dates (${total})`;
        if (panel.hidden) return;
        summary.textContent = text;
        notice.textContent = noticeText;
        retry.hidden = !canRetry;
        loadMore.textContent = loadingMore ? 'Stop loading' : 'Load more photos';
        exportCsv.textContent = exporting ? 'Cancel export' : 'Export CSV';
        exportCsv.disabled = photos.length === 0 && !exporting;
        const nodes = photos.map((photo) => card(photo, basis));
        const unchanged = nodes.length === grid.children.length && nodes.every((node, i) => node === grid.children[i]);
        if (!unchanged) grid.replaceChildren(...nodes);
      },
      clear() {
        cards.clear();
        grid.replaceChildren();
      },
    };
  }

  globalThis.Mapsint = Object.assign(globalThis.Mapsint ?? {}, { createPanel });
})();
