import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/meta-loader.js';

const { createMetaLoader } = globalThis.MapsPhotoDates;
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

test('requests each photo once', async () => {
  const requested = [];
  const loaded = [];
  const loader = createMetaLoader({
    load: async (id) => (requested.push(id), { id }),
    onLoaded: (id, meta) => loaded.push([id, meta]),
    delayMs: 0,
  });
  loader.enqueue(['A', 'B']);
  loader.enqueue(['A', 'B', 'C']);
  await settle();
  assert.deepEqual(requested.sort(), ['A', 'B', 'C']);
  assert.equal(loaded.length, 3);
  assert.equal(loader.pending(), 0);
});

test('stops asking after a failure and resumes on retry', async () => {
  let failing = true;
  const requested = [];
  const errors = [];
  const loader = createMetaLoader({
    load: async (id) => {
      requested.push(id);
      if (failing) throw new Error('HTTP 429');
      return { id };
    },
    onLoaded: () => {},
    onError: (error) => errors.push(error.message),
    concurrency: 1,
    delayMs: 0,
  });
  loader.enqueue(['A', 'B', 'C']);
  await settle();
  assert.deepEqual(requested, ['A']);
  assert.deepEqual(errors, ['HTTP 429']);
  assert.equal(loader.pending(), 3);

  failing = false;
  loader.retry();
  await settle();
  assert.deepEqual(requested, ['A', 'A', 'B', 'C']);
  assert.equal(loader.pending(), 0);
});

test('reset discards queued work and late answers', async () => {
  let release;
  const loaded = [];
  const loader = createMetaLoader({
    load: (id) => new Promise((resolve) => (release = () => resolve({ id }))),
    onLoaded: (id) => loaded.push(id),
    concurrency: 1,
    delayMs: 0,
  });
  loader.enqueue(['A', 'B']);
  loader.reset();
  release();
  await settle();
  assert.deepEqual(loaded, []);
  assert.equal(loader.pending(), 0);
});
