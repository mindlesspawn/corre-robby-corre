import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as THREE from 'three';
import { HOME_IDS, HOME_ITEMS, HOME_SLOTS, HOME_THEMES, restoreHome, chooseHomePiece, nextHomeGift } from '../src/home-progress.js';
import { buildHomePiece, homeBase, homeCamera } from '../src/home-scene.js';
import { disposeObject } from '../src/looks.js';
import { emojiFile } from '../src/emoji.js';
import { store } from '../src/storage.js';

test('home choices can only fill earned projects, can be changed, and never spend another gift', () => {
  const home = restoreHome({ earned: 2 });
  assert.equal(nextHomeGift(home), 0);
  for (const [slot, choice] of [[-1, 0], [2, 0], [0.5, 0], [0, 2], [0, true]]) assert.equal(chooseHomePiece(home, slot, choice), null);
  const first = chooseHomePiece(home, 0, 1);
  assert.equal(nextHomeGift(first), 1);
  assert.equal(first.earned, 2);
  assert.equal(home.pieces[0], null, 'rendered state is not mutated behind the save layer');
  const changed = chooseHomePiece(first, 0, 0);
  assert.equal(changed.earned, 2);
  assert.equal(changed.pieces[0], 0);
  assert.equal(nextHomeGift(chooseHomePiece(changed, 1, 1)), -1);
  assert.deepEqual(restoreHome({ earned: Infinity, pieces: [1, 1] }), restoreHome());
  assert.equal(restoreHome({ earned: 100 }).earned, HOME_SLOTS);
  assert.equal(restoreHome({ earned: 1, pieces: [1, 1, 99] }).pieces[1], null);
});

test('gifts and choices survive reload and stay separate by age and character without affecting learning or points', async () => {
  let raw = JSON.stringify({ age: 4, ageGroupsVersion: 1, totalPoints: 91, learning: { 4: { numbers: { answered: 10, credit: 7 } } } });
  globalThis.window = { localStorage: { getItem: () => raw, setItem: (_, value) => { raw = value; } } };
  await store.init();
  const learning = store.learning();
  assert.equal(store.earnHomeGift('unknown'), false);
  assert.equal(store.earnHomeGift('dino'), true);
  assert.equal(store.placeHomePiece('dino', 0, 1), true);
  assert.equal(store.placeHomePiece('dino', 1, 0), false);
  await store.init();
  assert.equal(store.characterHome('dino').pieces[0], 1);
  assert.equal(store.characterHome('ninja').earned, 0);
  assert.equal(store.characterHome('dino', 3).earned, 0);
  assert.deepEqual(store.learning(), learning);
  assert.equal(store.get().totalPoints, 91);
  for (let i = 0; i < 20; i++) store.earnHomeGift('dino');
  assert.equal(store.characterHome('dino').earned, HOME_SLOTS);
  assert.equal(store.earnHomeGift('dino'), false);
  store.earnHomeGift('ninja', 3);
  store.eraseLevels([4]);
  await store.init();
  assert.equal(store.characterHome('dino', 4).earned, 0);
  assert.equal(store.characterHome('ninja', 3).earned, 1);
  store.eraseHighScores();
  assert.equal(store.characterHome('ninja', 3).earned, 1);
  store.eraseEverything();
  await store.init();
  assert.equal(store.characterHome('ninja', 3).earned, 0);
});

test('each character has six projects with two illustrated choices and bounded mobile geometry', () => {
  for (const id of HOME_IDS) {
    assert.equal(HOME_THEMES[id].projects.length, HOME_SLOTS);
    for (const options of HOME_THEMES[id].projects) {
      assert.equal(options.length, 2); assert.notEqual(options[0], options[1]);
      for (const option of options) assert(HOME_ITEMS[option]);
    }
    const base = homeBase(id);
    assert(new THREE.Box3().setFromObject(base).max.y > 2, 'a complete home remains when a model is unavailable');
    disposeObject(base);
  }
  for (const [id, item] of Object.entries(HOME_ITEMS)) {
    const piece = buildHomePiece(id), bounds = new THREE.Box3().setFromObject(piece);
    assert(!bounds.isEmpty(), id);
    assert(bounds.max.y < 2.5 && bounds.min.y > -0.3, `${id} stays on its plot`);
    let triangles = 0;
    piece.traverse(node => { if (node.isMesh) triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3; });
    assert(triangles < 9000, `${id}: ${triangles} triangles`);
    assert(existsSync(new URL(`../public/${emojiFile(item.icon)}`, import.meta.url)), `${id} has a bundled fallback picture`);
    disposeObject(piece);
  }
  for (const [width, height] of [[296, 180], [366, 450], [760, 600]]) {
    const camera = homeCamera(width, height);
    for (let i = 0; i < 32; i++) {
      const angle = i * Math.PI / 16;
      const projected = new THREE.Vector3(Math.cos(angle) * 5.15, 0, Math.sin(angle) * 5.15).project(camera);
      assert(Math.abs(projected.x) < 1.05 && Math.abs(projected.y) < 1.05, `${width}x${height}: island is framed`);
    }
  }
});
