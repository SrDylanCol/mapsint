import test from 'node:test';
import assert from 'node:assert/strict';

const LIST_URL = 'https://www.google.com/maps/_/MapsWizUi/data/batchexecute?rpcids=hspqX';
const messages = [];
const received = [];

globalThis.XMLHttpRequest = class {
  open() {}
};
globalThis.window = {
  location: { origin: 'https://www.google.com', href: 'https://www.google.com/maps' },
  postMessage: (message) => messages.push(message),
  fetch: async (input, init) => {
    received.push(await new Request(input, init).text());
    return new Response('photos');
  },
};
await import('../src/page-hook.js');

async function send(...args) {
  messages.length = 0;
  received.length = 0;
  const response = await window.fetch(...args);
  const text = await response.text();
  await new Promise((resolve) => setTimeout(resolve, 10));
  return text;
}

const expected = { source: 'maps-photo-dates', kind: 'list', text: 'photos', body: 'f.req=place' };

test('forwards the body of a list request sent as a Request object', async () => {
  assert.equal(await send(new Request(LIST_URL, { method: 'POST', body: 'f.req=place' })), 'photos');
  assert.deepEqual(messages, [expected]);
  assert.deepEqual(received, ['f.req=place']);
});

test('forwards the body of a list request sent as options', async () => {
  assert.equal(await send(LIST_URL, { method: 'POST', body: 'f.req=place' }), 'photos');
  assert.deepEqual(messages, [expected]);
  assert.deepEqual(received, ['f.req=place']);
});

test('ignores unrelated requests', async () => {
  assert.equal(await send('https://www.google.com/maps/other'), 'photos');
  assert.deepEqual(messages, []);
});
