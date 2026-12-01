import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { CONFIG, roundRules } from '../src/config.js';
import { Game } from '../src/game.js';
import { ITEMS, makeQuestion } from '../src/questions.js';
import { OBJECT_ART } from '../src/object-art.js';
import { emojiFile } from '../src/emoji.js';

test('ordinary rounds stop after five gates at every age; endless rounds continue', () => {
  for (const age of [3, 4, 5, 6]) for (const endless of [false, true]) {
    const { doors, clearAt } = roundRules(age);
    assert.equal(doors, 5);
    assert(clearAt > doors / 2 && clearAt < doors);
    let questions = 0, finished = 0;
    const game = Object.assign(Object.create(Game.prototype), {
      age, endless, gapTimer: 0, doorsDone: doors - 1, row: { state: 'none' }, events: {},
      nextQuestion() { questions++; }, startFinish() { finished++; },
    });
    game.updateRow(1 / 60);
    assert.equal(questions, 1); assert.equal(finished, 0);
    game.doorsDone++;
    game.updateRow(1 / 60);
    assert.equal(finished, endless ? 0 : 1);
    assert.equal(questions, endless ? 2 : 1);
  }
  assert.equal(CONFIG.celebrateTime, 10);
});

test('the third correct answer gets a trick and the fifth gate leads into the party', () => {
  for (const endless of [false, true]) {
    const reactions = [];
    let parties = 0, questions = 0;
    const game = Object.assign(Object.create(Game.prototype), {
      age: 3, endless, endlessTravel: 5, score: 0, doorsDone: 0, results: [], speedSteps: 0,
      row: { chosen: 0, question: { answer: 1 } }, doors: [{}], runnerZ: 0,
      character: { react(move) { reactions.push(move); } }, events: {},
      drawSign() {}, popSparks() {}, report() {},
      startFinish() { parties++; }, nextQuestion() { questions++; },
    });
    for (let i = 0; i < (endless ? 6 : 5); i++) game.answeredRight();
    assert.deepEqual(reactions, ['cheer', 'cheer', 'trick', 'cheer', 'cheer', ...(endless ? ['trick'] : [])]);
    game.row.state = 'none'; game.gapTimer = 0;
    game.updateRow(1 / 60);
    assert.equal(parties, endless ? 0 : 1);
    assert.equal(questions, endless ? 1 : 0);
  }
});

test('approved object exports are small, intact and selected by both picture renderers', async () => {
  const manifest = JSON.parse(await readFile(new URL('../public/art/objects/provenance.json', import.meta.url)));
  assert.equal(manifest.assets.length, 18);
  let bytes = 0;
  for (const asset of manifest.assets) {
    const file = emojiFile(asset.symbol);
    assert.equal(file, OBJECT_ART[asset.symbol]);
    const buffer = await readFile(new URL(`../public/${file}`, import.meta.url));
    assert.equal(buffer.readUInt32BE(16), 256);
    assert.equal(buffer.readUInt32BE(20), 256);
    assert.equal(createHash('sha256').update(buffer).digest('hex'), asset.sha256);
    bytes += buffer.length;
  }
  assert(bytes < 1024 * 1024);
  assert(emojiFile('🐶').endsWith('.svg'), 'Existing non-library pictures remain available');
});

test('later number review introduces library objects without changing opening lessons', () => {
  let seed = 314159;
  const random = Math.random;
  Math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  try {
    for (const [level, item] of [[0, 'strawberry'], [1, 'apple']]) {
      for (let i = 0; i < 40; i++) {
        const q = makeQuestion('numbers', 3, level);
        assert.equal(q.item, item); assert.equal(q.doorItem, item);
      }
    }
    const seen = new Set();
    for (let i = 0; i < 2400; i++) {
      const q = makeQuestion('numbers', 4, 9);
      if (q.doors === 'objects') {
        assert(ITEMS[q.item]); assert(OBJECT_ART[ITEMS[q.item]]);
        seen.add(q.item);
      }
    }
    for (const item of ['banana', 'pear', 'crown', 'gem', 'key', 'bus', 'cup', 'tree']) assert(seen.has(item));
  } finally { Math.random = random; }
});
