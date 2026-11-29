import test from 'node:test';
import assert from 'node:assert/strict';
import { store } from '../src/storage.js';

async function load(saved) {
  globalThis.window = { localStorage: { getItem: () => JSON.stringify(saved), setItem() {} } };
  return store.init();
}

test('new and existing players default to Pick doors while saved Run & choose is retained', async () => {
  for (const saved of [{}, { tutorialAges: {3: true}, totalPoints: 30 }, {playMode: 'invalid'}]) {
    await load(saved);
    assert.equal(store.playMode(), 'pick');
    assert.equal(store.knowsMode(), false);
  }
  await load({playMode: 'run', totalPoints: 30});
  assert.equal(store.playMode(), 'run');
  assert.equal(store.get().totalPoints, 30);
});

test('tutorial completion is separate for each age and play mode and survives reloading', async () => {
  await load({age: 4});
  store.finishTutorial('pick');
  assert.equal(store.knowsMode('pick'), true);
  assert.equal(store.knowsMode('run'), false);
  store.update({age: 3});
  assert.equal(store.knowsMode('pick'), false);
  store.finishTutorial('run');
  await load(store.get());
  assert.equal(store.knowsMode('run'), true);
  assert.equal(store.knowsMode('pick'), false);
  store.update({age: 4});
  assert.equal(store.knowsMode('pick'), true);
  assert.equal(store.knowsMode('run'), false);
  store.eraseEverything();
  assert.equal(store.knowsMode('pick'), false);
  assert.equal(store.knowsMode('run'), false);
});
