import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import config from '../vite.config.js';
import { CHARACTERS } from '../src/characters.js';
import { SCENERY } from '../src/scenery.js';

const source = await readFile(new URL('../src/model-loader.js', import.meta.url), 'utf8');
const revisions = JSON.parse(config.define.__MODEL_REVISIONS__);

async function harness(fetch) {
  const timers = new Map();
  let timerId = 0;
  const context = vm.createContext({ URL, AbortController, fetch,
    __MODEL_REVISIONS__: revisions,
    setTimeout(callback, delay) { timers.set(++timerId, { callback, delay }); return timerId; },
    clearTimeout(id) { timers.delete(id); },
  });
  const module = new vm.SourceTextModule(source, { context });
  await module.link(() => {});
  await module.evaluate();
  return { ...module.namespace, timers };
}

test('every shipped model has a content-specific URL under both the website and bundled iOS path', async () => {
  const h = await harness();
  for (const { look } of [...CHARACTERS, ...SCENERY]) {
    const bytes = await readFile(new URL(`../public/${look.src}`, import.meta.url));
    const digest = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    for (const base of ['https://example.com/corre-robby-corre/', 'capacitor://localhost/']) {
      const url = h.modelAssetURL(look.src, base);
      assert.equal(url.searchParams.get('v'), digest);
      assert.equal(url.href.split('?')[0], new URL(look.src, base).href);
    }
  }
});

test('a temporary download failure retries without reusing cached data', async () => {
  const calls = [];
  const h = await harness(async (url, options) => {
    calls.push({ url: String(url), ...options });
    return calls.length === 1 ? { ok: false, status: 503 }
      : { ok: true, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer };
  });
  const url = h.modelAssetURL('models/dinosaur.glb', 'https://example.com/game/');
  const result = await h.loadModelAsset(url, (bytes, base) => ({ size: bytes.byteLength, base }));
  assert.deepEqual(result, { size: 3, base: 'https://example.com/game/models/' });
  assert.deepEqual(calls.map(call => call.cache), ['default', 'reload']);
  assert.equal(calls[0].url, calls[1].url);
  assert.equal(h.timers.size, 0);
});

test('damaged model data is retried and persistent failure remains bounded', async () => {
  let requests = 0;
  const h = await harness(async () => { requests++; return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) }; });
  await assert.rejects(h.loadModelAsset(new URL('https://example.com/model.glb'), () => {
    throw new Error('Damaged GLB');
  }), /Damaged GLB/);
  assert.equal(requests, 2);
  assert.equal(h.timers.size, 0);
});

test('a slow mobile request gets thirty seconds and a fresh signal after timeout', async () => {
  const signals = [];
  const h = await harness((_url, { signal }) => {
    signals.push(signal);
    if (signals.length === 2) return Promise.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
    return new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('Timeout'))));
  });
  const pending = h.loadModelAsset(new URL('https://example.com/model.glb'), bytes => bytes.byteLength);
  const timer = [...h.timers.values()][0];
  assert.equal(timer.delay, 30000);
  timer.callback();
  assert.equal(await pending, 8);
  assert.equal(signals[0].aborted, true);
  assert.equal(signals[1].aborted, false);
  assert.equal(h.timers.size, 0);
});
