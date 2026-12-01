import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as THREE from 'three';
import { HOME_IDS, HOME_ITEMS, HOME_SLOTS, HOME_THEMES, HOME_RADIUS, HOME_SPOTS, restoreHome, chooseHomePiece, nextHomeGift, moveHomePiece, homePosition, homeReward } from '../src/home-progress.js';
import { buildHomePiece, homeBase, homeCamera } from '../src/home-scene.js';
import { disposeObject } from '../src/looks.js';
import { emojiFile } from '../src/emoji.js';
import { store } from '../src/storage.js';

test('reward previews keep skipped gifts and match the next island choices for each character', () => {
  for (const character of HOME_IDS) {
    const home = restoreHome({ earned: 3, pieces: [null, 1, null] });
    const before = structuredClone(home);
    const reward = homeReward(character, home);
    assert.equal(reward.kind, 'gift'); assert.equal(reward.slot, 0);
    assert.deepEqual(reward.items, HOME_THEMES[character].projects[0]);
    assert.deepEqual(home, before, 'previewing or skipping never spends a gift');
    const placed = chooseHomePiece(home, 0, 1);
    assert.equal(homeReward(character, placed).slot, 2, 'returning from placement shows the next unplaced gift');
  }
});

test('placed and complete islands offer a visit instead of promising another gift', () => {
  for (const character of HOME_IDS) {
    assert.equal(homeReward(character, restoreHome()), null);
    for (const earned of [1, 6]) {
      const home = restoreHome({earned, pieces: Array(earned).fill(1)});
      const reward = homeReward(character, home);
      assert.equal(reward.kind, 'visit'); assert.equal(reward.slot, null);
      assert.deepEqual(reward.items, HOME_THEMES[character].projects.slice(0, earned).map(options => options[1]).slice(-2));
    }
  }
});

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
  assert.equal(store.moveHomePiece('dino', 0, [-3.6, 0.2]), true);
  assert.equal(store.placeHomePiece('dino', 1, 0), false);
  await store.init();
  assert.equal(store.characterHome('dino').pieces[0], 1);
  assert.deepEqual(store.characterHome('dino').positions[0], [-3.6, 0.2]);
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

test('old homes retain default positions and moving cannot lose pieces or cover the house and character', () => {
  const home = restoreHome({ earned: 6, pieces: [0, 0, 0, 0, 0, 0] });
  assert.deepEqual(homePosition(home, 0), HOME_SPOTS[0]);
  for (const point of [[NaN, 2], [Infinity, 0], ['1', 2], [1], null]) assert.equal(moveHomePiece(home, 0, point), null);
  assert.equal(moveHomePiece(restoreHome({ earned: 1 }), 0, [1, 2]), null, 'unbuilt pieces cannot move');
  assert.equal(moveHomePiece(home, 9, [1, 2]), null);
  for (const point of [[100, 100], [0, -2.4], [0, 1.05], HOME_SPOTS[1], [-3.4, 0]]) {
    const moved = moveHomePiece(home, 0, point), [x, z] = moved.positions[0];
    assert(Math.hypot(x, z) <= HOME_RADIUS + 0.001);
    assert(Math.hypot(x, z + 2.4) >= 1.85);
    assert(Math.hypot(x, z - 1.05) >= 1.35);
    for (let i = 1; i < 6; i++) assert(Math.hypot(x - HOME_SPOTS[i][0], z - HOME_SPOTS[i][1]) >= 1.55);
    assert.deepEqual(moved.pieces, home.pieces); assert.equal(moved.earned, 6);
    assert.deepEqual(chooseHomePiece(moved, 0, 1).positions, moved.positions, 'changing the model keeps its place');
    assert.deepEqual(restoreHome(moved), moved);
  }
  assert.equal(home.positions[0], null, 'a cancelled preview cannot mutate the saved home');
  const damaged = restoreHome({ earned: 1, pieces: [1], positions: [[999, 999]] });
  assert.deepEqual(homePosition(damaged, 0), HOME_SPOTS[0]);
});

test('new gifts find nearby room when an existing decoration was moved to their default spot', () => {
  let home = chooseHomePiece(restoreHome({ earned: 2 }), 0, 0);
  home = moveHomePiece(home, 0, HOME_SPOTS[1]);
  home = chooseHomePiece(home, 1, 0);
  const a = homePosition(home, 0), b = homePosition(home, 1);
  assert(Math.hypot(a[0] - b[0], a[1] - b[1]) >= 1.55);
});

test('each character has eighteen projects with illustrated choices and bounded mobile geometry', () => {
  for (const id of HOME_IDS) {
    assert.equal(HOME_THEMES[id].projects.length, HOME_SLOTS);
    for (const options of HOME_THEMES[id].projects) {
      assert.equal(options.length, 2); assert.equal(new Set(options).size, options.length);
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
