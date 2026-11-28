import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENERY, sceneFor } from '../src/scenery.js';
import { Game } from '../src/game.js';
import { CONFIG } from '../src/config.js';

test('levels cycle through three distinct settings and princess starts in the castle', () => {
  assert.equal(new Set(Array.from({ length: 3 }, (_, i) => sceneFor('numbers', i).id)).size, 3);
  assert.equal(sceneFor('princess', 0).id, 'castle');
  for (let i = 0; i < 10; i++) assert(SCENERY.includes(sceneFor('numbers', i)));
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
