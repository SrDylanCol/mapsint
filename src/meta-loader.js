// Loads photo metadata slowly and stops at the first failure, so the extension
// never insists when Google starts rejecting requests.
(() => {
  function createMetaLoader({ load, onLoaded, onError = () => {}, concurrency = 2, delayMs = 150 }) {
    let queue = [];
    let known = new Set();
    let active = 0;
    let paused = false;
    let generation = 0;

    async function run(id) {
      const startedIn = generation;
      active += 1;
      try {
        const meta = await load(id);
        if (startedIn !== generation) return;
        onLoaded(id, meta);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      } catch (error) {
        if (startedIn !== generation) return;
        queue.unshift(id);
        paused = true;
        onError(error);
      } finally {
        if (startedIn === generation) {
          active -= 1;
          pump();
        }
      }
    }

    function pump() {
      while (!paused && active < concurrency && queue.length > 0) run(queue.shift());
    }

    return {
      enqueue(ids) {
        for (const id of ids) {
          if (known.has(id)) continue;
          known.add(id);
          queue.push(id);
        }
        pump();
      },
      retry() {
        paused = false;
        pump();
      },
      reset() {
        generation += 1;
        queue = [];
        known = new Set();
        active = 0;
        paused = false;
      },
      pending: () => queue.length + active,
    };
  }

  globalThis.MapsPhotoDates = Object.assign(globalThis.MapsPhotoDates ?? {}, { createMetaLoader });
})();
