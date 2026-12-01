import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WORLD_SCALE, SECTION_SIZE, sectionOrigin, toWorldPoint, worldSection, sectionNeighbors, worldBounds } from '../src/home-world.js';
import { buildConnectedWorld, buildConnectedBlocks, buildWorldBlocks, worldCamera, wholeWorldView, limitWorldView } from '../src/home-scene.js';
import { restoreHome, changeHomeBlock, BLOCK_STEP } from '../src/home-progress.js';
import { disposeObject } from '../src/looks.js';

test('sections join without gaps and only unlocked land accepts world taps', () => {
  for (let count = 1; count <= 4; count++) {
    for (let yard = 0; yard < 4; yard++) {
      const point = toWorldPoint(yard, [2 * BLOCK_STEP, -3 * BLOCK_STEP]);
      const target = worldSection(point, count);
      if (yard >= count) assert.equal(target, null);
      else {
        assert.equal(target.yard, yard);
        target.point.forEach((n, i) => assert(Math.abs(n - [2 * BLOCK_STEP, -3 * BLOCK_STEP][i]) < 1e-12));
      }
    }
  }
  assert.equal(sectionOrigin(0)[0] + SECTION_SIZE / 2, sectionOrigin(1)[0] - SECTION_SIZE / 2);
  assert.equal(sectionNeighbors(0, 1).right, false);
  assert.equal(sectionNeighbors(0, 2).right, true);
  assert.equal(sectionNeighbors(1, 2).left, true);
  assert.equal(sectionNeighbors(0, 3).back, true);
  assert.equal(sectionNeighbors(2, 3).right, false);
  assert.equal(worldSection([999, 999], 4), null);
  assert.equal(worldSection([NaN, 1], 4), null);
  assert.equal(worldSection(null, 4), null);
});

test('connected render keeps saved stacks in their own sections and makes blocks 80% larger', () => {
  let home = restoreHome({ rounds: 9, earned: 6, pieces: [0, 1, 0, 1, 0, 1] });
  home = changeHomeBlock(home, 1, [1.9, -1.9], 'stone');
  home = changeHomeBlock(home, 1, [1.9, -1.9], 'rose');
  home = changeHomeBlock(home, 3, [1.9, -1.9], 'grass');
  home = restoreHome(home);
  const original = structuredClone(home), connected = buildConnectedBlocks(home.blocks, 4);
  connected.updateMatrixWorld(true);
  assert.deepEqual(home, original);
  assert.deepEqual(restoreHome(home), original);
  const first = connected.children[1].children[0], other = connected.children[3].children[0];
  assert.equal(first.userData.worldCell.yard, 1); assert.equal(other.userData.worldCell.yard, 3);
  assert.deepEqual(first.userData.worldCell.point, [1.9, -1.9]);
  const position = first.getWorldPosition(new THREE.Vector3()), target = toWorldPoint(1, [1.9, -1.9]);
  assert.equal(position.x, target[0]); assert.equal(position.z, target[1]);
  const old = buildWorldBlocks([home.blocks[0]], 1);
  const oldSize = new THREE.Box3().setFromObject(old).getSize(new THREE.Vector3());
  const size = new THREE.Box3().setFromObject(first).getSize(new THREE.Vector3());
  for (const axis of ['x', 'y', 'z']) assert(Math.abs(size[axis] / oldSize[axis] - WORLD_SCALE) < 1e-5);
  assert(changeHomeBlock(home, 3, [0, 1], 'stone'), 'new land has no invisible character reservation');
  disposeObject(old); disposeObject(connected);
});

test('whole-world view frames every unlocked section on small and tall phones', () => {
  for (let count = 1; count <= 4; count++) for (const [width, height] of [[296, 180], [366, 450], [760, 600]]) {
    const view = wholeWorldView(width, height, count), camera = worldCamera(width, height, view, count), b = worldBounds(count);
    for (const x of [b.minX, b.maxX]) for (const z of [b.minZ, b.maxZ]) for (const y of [-1.2, 7.2]) {
      const p = new THREE.Vector3(x, y, z).project(camera);
      assert(Math.abs(p.x) < 1 && Math.abs(p.y) < 1, `${count} sections at ${width}x${height}`);
    }
    for (let yard = 0; yard < count; yard++) assert.deepEqual(limitWorldView({ zoom: 1.6, pan: sectionOrigin(yard) }, count).pan, sectionOrigin(yard));
  }
});

test('world growth retains earlier section origins and releases every section buffer', () => {
  for (let count = 1; count <= 4; count++) {
    const world = buildConnectedWorld('ninja', count);
    assert.equal(world.children.length, count);
    let disposed = 0;
    world.children.forEach((section, yard) => {
      assert.equal(section.position.x, sectionOrigin(yard)[0]);
      assert.equal(section.position.z, sectionOrigin(yard)[1]);
      section.traverse(node => { if (node.isInstancedMesh) node.addEventListener('dispose', () => disposed++); });
    });
    disposeObject(world); assert.equal(disposed, count);
  }
});
