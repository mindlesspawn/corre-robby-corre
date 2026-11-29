import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENERY, sceneFor } from '../src/scenery.js';
import { Game } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { celebrationStage, partyJump, partyFraming } from '../src/celebration.js';
import * as THREE from 'three';
import { disposeObject } from '../src/looks.js';

test('levels cycle through three distinct settings and princess starts in the castle', () => {
  assert.equal(new Set(Array.from({ length: 3 }, (_, i) => sceneFor('numbers', i).id)).size, 3);
  assert.equal(sceneFor('princess', 0).id, 'castle');
  for (let i = 0; i < 10; i++) assert(SCENERY.includes(sceneFor('numbers', i)));
});

test('interactive celebration is bounded, never scores, and allows an early exit after the entrance', () => {
  let jumps = 0, ends = 0;
  const game = Object.assign(Object.create(Game.prototype), {
    mode: 'finishing', endless: false, finishTimer: 1, partyJumpTime: 1, score: 4,
    results: [], confettiTimer: 1, popSparks() {}, dancers: [],
    events: { onPartyJump() { jumps++; }, onRunEnd() { ends++; } }, age: 3,
  });
  assert.equal(game.celebrateTap(), false);
  assert.equal(game.finishParty(), false);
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
    for (const x of [-2.65, 2.65]) for (const y of [0, 4.6]) for (const z of [-2.4, 1.4]) {
      const p = new THREE.Vector3(x, y, z).project(camera);
      const px = (p.x + 1) * width / 2, py = (1 - p.y) * height / 2;
      assert(px >= 8 && px <= width - 8, `${width}x${height}: horizontal clipping`);
      assert(py >= Math.max(100, height * .19) - .01 && py <= height - 158 + .01, `${width}x${height}: title or controls overlap`);
    }
  }
});

for (const def of SCENERY) test(`${def.id} landmark stays within its offline mobile asset budget`, async () => {
  const data = await readFile(new URL(`../public/${def.look.src}`, import.meta.url));
  const gltf = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)));
  assert(data.length < 1024 * 1024);
  for (const resource of [...gltf.buffers, ...gltf.images]) assert(!resource.uri || resource.uri.startsWith('data:'));
  const triangles = gltf.meshes.flatMap(mesh => mesh.primitives).reduce((sum, p) => sum + gltf.accessors[p.indices].count / 3, 0);
  assert(triangles <= 5000);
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
