import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { restoreHome, changeHomeBlock, courtyardCount, BLOCK_STEP, moveHomePiece, HOME_SPOTS } from '../src/home-progress.js';
import { homeBase, homeCamera, buildWorldBlocks, limitHomeView } from '../src/home-scene.js';
import { disposeObject } from '../src/looks.js';
import { store } from '../src/storage.js';

test('a tap snaps a block, stacks at most three, and removal takes only the top', () => {
  const original = restoreHome({ rounds: 3 });
  let home = changeHomeBlock(original, 1, [2.01, -1.88], 'stone');
  assert.deepEqual(home.blocks, [{ yard: 1, x: 2, z: -2, h: 0, kind: 'stone' }]);
  assert.deepEqual(original.blocks, []);
  home = changeHomeBlock(home, 1, [1.9, -1.9], 'rose');
  home = changeHomeBlock(home, 1, [1.9, -1.9], 'grass');
  assert.equal(changeHomeBlock(home, 1, [1.9, -1.9], 'stone'), null);
  assert.deepEqual(home.blocks.map(b => b.h), [0, 1, 2]);
  home = changeHomeBlock(home, 1, [1.9, -1.9], 'erase');
  assert.deepEqual(home.blocks.map(b => b.kind), ['stone', 'rose']);
  assert.deepEqual(restoreHome(home), home);
});

test('building cannot enter locked yards, leave the courtyard, or cover characters and gift plots', () => {
  const home = restoreHome({ earned: 6 });
  for (const [yard, point, kind] of [[3, [2, 2], 'stone'], [0, [100, 100], 'stone'], [0, [NaN, 1], 'stone'],
    [0, [0, 1], 'stone'], [0, [0, -2.4], 'stone'], [0, [3, 1.4], 'stone'], [0, [0, 0], 'unknown']])
    assert.equal(changeHomeBlock(home, yard, point, kind), null);
  assert.equal(changeHomeBlock(home, 1, [2, -2], 'erase'), null);
  assert.equal(courtyardCount(restoreHome()), 1);
  assert.deepEqual([2, 3, 6, 9, 1000].map(rounds => courtyardCount(restoreHome({ rounds }))), [1, 2, 3, 4, 4]);
});

test('damaged or oversized saved block arrays are bounded and unsupported stacks are discarded', () => {
  const base = { yard: 0, x: -4, z: 0, h: 0, kind: 'stone' };
  const home = restoreHome({ rounds: 3, blocks: [null, base, base, { ...base, h: 2 }, { ...base, yard: 2 }, { ...base, x: Infinity }, { ...base, kind: 'bad' }] });
  assert.deepEqual(home.blocks, [base]);
  assert.equal(restoreHome({ rounds: -100 }).rounds, 0);
  assert.deepEqual(restoreHome({ blocks: 'bad' }).blocks, []);
});

test('gift moves avoid construction blocks and retain their original choices', () => {
  let home = restoreHome({ earned: 6, pieces: [0, 1, 0, 1, 0, 1] });
  home = changeHomeBlock(home, 0, [-3.8, -3.8], 'stone');
  assert(home);
  const moved = moveHomePiece(home, 0, [-3.8, -3.8]);
  assert(Math.hypot(moved.positions[0][0] + 3.8, moved.positions[0][1] + 3.8) >= 1.2);
  assert.deepEqual(moved.pieces, home.pieces);
  assert.deepEqual(moved.blocks, home.blocks);
});

test('courtyard geometry is square and construction is centered on its snapped grid', () => {
  for (const character of ['apple', 'princess', 'dino', 'ninja']) {
    for (const yard of [0, 1, 3]) {
      const base = homeBase(character, yard), bounds = new THREE.Box3().setFromObject(base);
      assert.equal(base.name, 'castle-courtyard');
      assert(bounds.min.x <= -5 && bounds.max.x >= 5 && bounds.min.z <= -5 && bounds.max.z >= 5);
      let released = 0;
      base.traverse(node => { if (node.isInstancedMesh) node.addEventListener('dispose', () => released++); });
      disposeObject(base);
      assert.equal(released, 1, 'courtyard instance buffers are released when switching yards');
    }
  }
  const blocks = buildWorldBlocks([{ yard: 1, x: 2, z: -3, h: 2, kind: 'stone' }], 1);
  assert.equal(blocks.children[0].position.x, 2 * BLOCK_STEP);
  assert.deepEqual(blocks.children[0].userData.blockCell, [2 * BLOCK_STEP, -3 * BLOCK_STEP]);
  disposeObject(blocks);
});

test('square courtyard corners fit short and tall phone views without side clipping', () => {
  for (const [width, height] of [[296, 180], [366, 450], [760, 600]]) {
    const camera = homeCamera(width, height);
    for (const x of [-5.25, 5.25]) for (const z of [-5.25, 5.25]) for (const y of [-.65, 2.2]) {
      const point = new THREE.Vector3(x, y, z).project(camera);
      assert(Math.abs(point.x) < 1 && Math.abs(point.y) < 1, `${width}x${height}: ${x},${y},${z}`);
    }
  }
});

test('close courtyard views enlarge tiles and keep exploration bounded with a full-view reset', () => {
  const wide = homeCamera(366, 450), close = homeCamera(366, 450, { zoom: 1.8, pan: [0, 0] });
  const tileWidth = camera => new THREE.Vector3(1, 0, 0).project(camera).x - new THREE.Vector3(0, 0, 0).project(camera).x;
  assert(Math.abs(tileWidth(close) / tileWidth(wide) - 1.8) < 1e-10);
  const moved = homeCamera(366, 450, { zoom: 1.8, pan: [2, -2] });
  assert(close.quaternion.angleTo(moved.quaternion) < 1e-7);
  assert.deepEqual(limitHomeView({ zoom: 99, pan: [100, -100] }), { zoom: 2.8, pan: [5, -5] });
  assert.deepEqual(limitHomeView({ zoom: 1, pan: [5, -5] }), { zoom: 1, pan: [0, 0] });
  assert.deepEqual(limitHomeView({ zoom: NaN, pan: [Infinity, NaN] }), { zoom: 1, pan: [0, 0] });
});

test('practice keeps opening yards after six gifts; building and Undo persist without rolling back progress', async () => {
  let raw = null;
  globalThis.window = { localStorage: { getItem: () => raw, setItem: (_, value) => { raw = value; } } };
  await store.init();
  for (let i = 0; i < 9; i++) store.earnHomeGift('ninja');
  const before = store.characterHome('ninja');
  assert.equal(before.rounds, 9); assert.equal(before.earned, 9); assert.equal(courtyardCount(before), 4);
  assert(store.changeHomeBlock('ninja', 3, [2, -2], 'grass'));
  store.earnHomeGift('ninja');
  await store.init();
  assert.equal(store.characterHome('ninja').blocks.length, 1);
  assert.equal(store.characterHome('apple').blocks.length, 0);
  store.restoreHomeLayout('ninja', before);
  assert.equal(store.characterHome('ninja').rounds, 10);
  assert.equal(store.characterHome('ninja').blocks.length, 0);
  assert.equal(store.characterHome('ninja').earned, 10);
  store.eraseLevels([4]); await store.init();
  assert.equal(store.characterHome('ninja').rounds, 0);
});
