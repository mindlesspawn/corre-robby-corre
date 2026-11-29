import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GAMES, ITEMS, makeQuestion } from '../src/questions.js';
import { askText, spokenAnswer, setLanguage } from '../src/text.js';
import { objectLayout } from '../src/quantity-layout.js';
import { Game } from '../src/game.js';
import { CONFIG } from '../src/config.js';

function sample(age, level, n = 120) {
  let seed = 42817 + age * 31 + level;
  const original = Math.random;
  Math.random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  try { return Array.from({ length: n }, () => makeQuestion('numbers', age, level)); }
  finally { Math.random = original; }
}

test('the first two age-three levels consistently match the same objects in rows', () => {
  for (const [level, item] of [[0, 'strawberry'], [1, 'apple']]) {
    for (const q of sample(3, level)) {
      assert.equal(q.doors, 'objects');
      assert.equal(q.item, item);
      assert.equal(q.doorItem, item);
      assert.equal(q.doorLayout, 'row');
      assert.deepEqual([...q.choices].sort(), [1, 2, 3]);
    }
  }
});

test('new layouts precede cross-object matching, then dots and supported numerals', () => {
  for (const q of sample(3, 2)) {
    assert.equal(q.item, q.doorItem);
    assert.equal(q.doorLayout, 'cluster');
  }
  for (const level of [4, 5]) for (const q of sample(3, level)) {
    assert.notEqual(q.item, q.doorItem);
    assert(ITEMS[q.item] && ITEMS[q.doorItem]);
    assert(Math.max(...q.choices) <= 3);
  }
  assert(sample(3, 6).every(q => q.doors === 'dots' && q.item === 'strawberry'));
  assert(sample(3, 7).every(q => q.doors === 'both' && q.item === 'strawberry'));
  assert(sample(3, 8).every(q => q.doors === 'objects' && q.item === q.doorItem));
  assert(sample(3, 8).some(q => q.answer === 4));
  assert.deepEqual(new Set(sample(3, 9).map(q => q.doors)), new Set(['objects', 'dots', 'both']));
});

test('all younger number levels have three distinct valid answers and age-appropriate caps', () => {
  for (const age of [3, 4]) {
    assert.equal(GAMES.numbers.plans[age].length, 10);
    for (let level = 0; level < 10; level++) for (const q of sample(age, level)) {
      assert.equal(q.choices.length, 3);
      assert.equal(new Set(q.choices).size, 3);
      assert.equal(q.choices[q.correctIndex], q.answer);
      assert(q.choices.every(n => Number.isInteger(n) && n >= 1 && n <= (age === 4 ? 5 : level < 8 ? 3 : 4)));
      if (q.doors === 'objects') {
        assert(ITEMS[q.doorItem]);
        assert(['row', 'cluster'].includes(q.doorLayout));
      }
      if (age === 3) assert.equal(q.kind, 'same', 'No early comparison or unsupported numeral questions');
    }
  }
  assert(sample(4, 4).every(q => q.kind === 'more'));
  assert(sample(4, 5).every(q => q.kind === 'fewer'));
  assert(sample(4, 6).every(q => q.doors === 'both'));
  assert(sample(4, 7).every(q => q.kind === 'find'));
});

test('picture groups are countable, spaced apart, and stay inside their door signs', () => {
  const size = 400 * 0.29;
  for (const layout of ['row', 'cluster']) for (let n = 1; n <= 5; n++) {
    const points = objectLayout(n, layout).map(([x, y]) => [x * 512, y * 400]);
    assert.equal(points.length, n);
    for (const [i, [x, y]] of points.entries()) {
      assert(x - size / 2 > 0 && x + size / 2 < 512);
      assert(y - size / 2 > 0 && y + size / 2 < 400);
      for (const [xx, yy] of points.slice(i + 1)) assert(Math.abs(xx - x) >= size || Math.abs(yy - y) >= size);
    }
  }
});

test('object answers retain the same extra counting time as dot answers', () => {
  const g = Object.assign(Object.create(Game.prototype), { age: 3, pace: CONFIG.paces.normal });
  const q = { kind: 'same', answer: 3, choices: [1, 3, 2] };
  assert.equal(g.thinkingTime({ ...q, doors: 'objects' }), g.thinkingTime({ ...q, doors: 'dots' }));
});

test('age four earns a small same-format challenge and a miss restores the starting level', () => {
  for (const results of [[], [true], [true, true], [true, true, false], [true, true, true, false]]) {
    for (let i = 0; i < 40; i++) {
      const q = makeQuestion('numbers', 4, 0, '', results);
      assert(Math.max(...q.choices) <= 3);
      assert.equal(q.doors, 'objects');
    }
  }
  const stretch = Array.from({length: 80}, () => makeQuestion('numbers', 4, 0, '', [true, true, true]));
  assert(stretch.some(q => q.answer === 4));
  for (const q of stretch) {
    assert(q.answer >= 3 && q.answer <= 4);
    assert.equal(q.doors, 'objects');
    assert.equal(q.item, q.doorItem);
    assert.equal(q.choices.length, new Set(q.choices).size);
  }
  for (let i = 0; i < 40; i++) {
    const younger = makeQuestion('numbers', 3, 0, '', [true, true, true]);
    assert(Math.max(...younger.choices) <= 3);
    assert.equal(younger.item, 'strawberry');
    const dots = makeQuestion('numbers', 4, 3, '', [true, true, true]);
    assert.equal(dots.kind, 'same');
    assert.equal(dots.doors, 'dots', 'Success does not suddenly introduce comparison rules');
  }
});

test('age-four challenge prompts remain available offline in both languages', async () => {
  try {
    for (const language of ['en', 'es']) {
      setLanguage(language);
      const clips = JSON.parse(await readFile(new URL(`../src/voice/${language}.json`, import.meta.url)));
      for (const gameId of Object.keys(GAMES)) for (let level = 0; level < 10; level++) {
        for (let i = 0; i < 40; i++) {
          const q = makeQuestion(gameId, 4, level, '', [true, true, true]);
          for (const text of [askText(q), spokenAnswer(q)]) assert(clips[text], `${language}: ${text}`);
          assert.equal(q.choices.length, 3);
          assert.equal(new Set(q.choices).size, 3);
          assert.equal(q.choices[q.correctIndex], q.answer);
        }
      }
    }
  } finally { setLanguage('en'); }
});

test('every younger-level prompt and correction has bundled English and Spanish speech', async () => {
  try {
    for (const language of ['en', 'es']) {
      setLanguage(language);
      const clips = JSON.parse(await readFile(new URL(`../src/voice/${language}.json`, import.meta.url)));
      const texts = new Set();
      for (const age of [3, 4]) for (let level = 0; level < 10; level++) for (const q of sample(age, level)) {
        texts.add(askText(q));
        texts.add(spokenAnswer(q));
        if (q.doors === 'objects') assert(!/dots|puntos/.test(askText(q)));
      }
      for (const text of texts) {
        assert(clips[text], `${language}: no recording for ${text}`);
        assert((await readFile(new URL(`../public/voice/${language}/${clips[text][0]}`, import.meta.url))).length > 1000);
      }
    }
  } finally { setLanguage('en'); }
});
