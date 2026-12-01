import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENERY, sceneFor, buildScenery, updateScenery, SCENERY_NEAR, SCENERY_SPAN } from '../src/scenery.js';
import { Game } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { celebrationStage, partyJump, partyFraming, PARTY_BOUNDS, PARTY_SPOTS, partyHeight, partyScale } from '../src/celebration.js';
import { CHARACTERS } from '../src/characters.js';
import * as THREE from 'three';
import { disposeObject } from '../src/looks.js';
import { ADVENTURE_TOWER } from '../src/block-buildings.js';

test('levels cycle through three distinct settings and princess starts in the castle', () => {
  assert.equal(new Set(Array.from({ length: 3 }, (_, i) => sceneFor('numbers', i).id)).size, 3);
  assert.equal(sceneFor('princess', 0).id, 'castle');
  for (let i = 0; i < 10; i++) assert(SCENERY.includes(sceneFor('numbers', i)));
});

test('interactive celebration is bounded, never scores, and allows an early exit', () => {
  let jumps = 0, ends = 0;
  const game = Object.assign(Object.create(Game.prototype), {
    mode: 'finishing', endless: false, finishTimer: 1, partyJumpTime: 1, score: 4,
    results: [], confettiTimer: 1, popSparks() {}, dancers: [],
    events: { onPartyJump() { jumps++; }, onRunEnd() { ends++; } }, age: 3,
  });
  assert.equal(game.celebrateTap(), false);
  game.finishTimer = 3;
  assert.equal(game.celebrateTap(), true);
  assert.equal(game.celebrateTap(), false, 'Rapid taps do not restart the jump');
  assert.equal(game.score, 4);
  assert.equal(jumps, 1);
  game.finishTimer = 5;
  assert.equal(game.finishParty(), true);
  assert.equal(ends, 1);
  assert.equal(game.finishParty(), false);
});

test('stage animation stays bounded and group jumps return to the floor', () => {
  const stage = celebrationStage();
  for (let time = 0; time < 20; time += 0.05) {
    stage.userData.animate(time);
    stage.traverse(object => assert(object.position.toArray().every(Number.isFinite)));
    const jump = partyJump(time);
    assert(jump.height >= 0 && jump.height <= 0.85);
  }
  assert(Math.abs(partyJump(1).height) < 1e-8);
  disposeObject(stage);
});

test('the entire jumping cast stays between the title and controls on phones and tablets', () => {
  for (const [width, height] of [[305, 553], [320, 568], [390, 844], [768, 1024], [1024, 768]]) {
    const frame = partyFraming(width, height);
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 200);
    camera.position.copy(frame.position);
    camera.lookAt(frame.target);
    camera.setViewOffset(width, height, 0, frame.offset, width, height);
    camera.updateMatrixWorld();
    for (const x of PARTY_BOUNDS.x) for (const y of PARTY_BOUNDS.y) for (const z of PARTY_BOUNDS.z) {
      const p = new THREE.Vector3(x, y, z).project(camera);
      const px = (p.x + 1) * width / 2, py = (1 - p.y) * height / 2;
      assert(px >= 8 && px <= width - 8, `${width}x${height}: horizontal clipping`);
      assert(py >= Math.max(126, height * .2) - .01 && py <= height - 164 + .01, `${width}x${height}: title or controls overlap`);
    }
  }
});

test('the rear characters’ faces clear the front heads for every selected character, including Apple behind Ninja', () => {
  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1024, 768]]) {
    const frame = partyFraming(width, height);
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 200);
    camera.position.copy(frame.position);
    camera.lookAt(frame.target);
    camera.setViewOffset(width, height, 0, frame.offset, width, height);
    camera.updateMatrixWorld();
    const screenY = (x, y, z) => (1 - new THREE.Vector3(x, y, z).project(camera).y) * height / 2;
    for (const selected of CHARACTERS) {
      const guests = CHARACTERS.filter(c => c !== selected);
      guests.sort((a, b) => Number(b.id === 'dino') - Number(a.id === 'dino'));
      const cast = [selected, ...guests];
      for (const jump of [0, 0.85]) for (let rear = 2; rear < 4; rear++) {
        const [rx, rz] = PARTY_SPOTS[rear];
        // The lower third of each face must stay above the front row's head,
        // with room for the small dance bounce and sway (shared jumps stay in sync).
        const faceBottom = screenY(rx, partyHeight(rear) + cast[rear].look.height * partyScale(rear) * 0.35 + jump, rz);
        for (let front = 0; front < 2; front++) {
          const [fx, fz] = PARTY_SPOTS[front];
          const headTop = screenY(fx, partyHeight(front) + cast[front].look.height * partyScale(front) + 0.2 + jump, fz);
          assert(faceBottom + 5 < headTop, `${selected.id}: ${cast[rear].id} hidden behind ${cast[front].id} at ${width}x${height}`);
        }
      }
    }
  }
});

for (const def of [...SCENERY, { ...ADVENTURE_TOWER, id: 'tower' }]) test(`${def.id} landmark stays within its offline mobile asset budget`, async () => {
  const data = await readFile(new URL(`../public/${def.look.src}`, import.meta.url));
  const gltf = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)));
  assert(data.length < 1024 * 1024);
  for (const resource of [...gltf.buffers, ...gltf.images]) assert(!resource.uri || resource.uri.startsWith('data:'));
  const triangles = gltf.meshes.flatMap(mesh => mesh.primitives).reduce((sum, p) => sum + gltf.accessors[p.indices].count / 3, 0);
  // One detailed castle replaces six 5k-triangle copies in the kingdom scene.
  assert(triangles <= (def.id === 'castle' ? 12000 : def.id === 'tower' ? 8000 : 5000));
});

test('every scenery theme includes the blue adventure tower away from the learning lanes', () => {
  for (const theme of SCENERY) {
    const scenery = buildScenery(theme);
    const towers = scenery.children.filter(node => node.name === 'adventure-tower');
    assert.equal(towers.length, 1);
    assert(Math.abs(towers[0].position.x) >= 8);
    assert(scenery.userData.movers.includes(towers[0]));
    disposeObject(scenery);
  }
});

test('kingdom has one main castle, supporting towers and moving scenery outside the lanes', () => {
  const scenery = buildScenery(SCENERY[1]);
  assert.equal(scenery.children.filter(node => node.name === 'castle-courtyard').length, 1);
  assert.equal(scenery.children.filter(node => node.name === 'block-watchtower').length, 4);
  for (const node of scenery.userData.movers) {
    assert(Math.abs(node.position.x) >= 3.9);
    const start = node.position.z;
    updateScenery(scenery, 0.05, 0.2);
    assert(Math.abs(node.position.z - start - 0.2) < 1e-8);
  }
  for (let frame = 0; frame < 2000; frame++) updateScenery(scenery, 0.05, 0.5);
  for (const node of scenery.userData.movers) {
    assert(node.position.z <= SCENERY_NEAR);
    assert(node.position.z > SCENERY_NEAR - SCENERY_SPAN);
  }
  const positions = scenery.userData.movers.map(node => node.position.z);
  updateScenery(scenery, 1, 0);
  assert.deepEqual(scenery.userData.movers.map(node => node.position.z), positions, 'Party can stop forward motion');
  disposeObject(scenery);
});

test('ordinary runs retain the full dance, endless runs retain their short finish, and end fires once', () => {
  for (const endless of [false, true]) {
    let ended = 0;
    const game = Object.assign(Object.create(Game.prototype), { mode: 'finishing', finishTimer: 0, confettiTimer: 0, runnerX: 0, runnerZ: 0, score: 10, level: 0, results: [], endless, popSparks() {}, events: { onRunEnd() { ended++; } } });
    const duration = endless ? CONFIG.endlessCelebrateTime : CONFIG.celebrateTime;
    for (let t = 0; t < duration - 0.1; t += 0.05) game.updateFinish(0.05);
    assert.equal(ended, 0); assert.equal(game.mode, 'finishing');
    game.updateFinish(0.15); assert.equal(ended, 1); assert.equal(game.mode, 'over');
  }
});
