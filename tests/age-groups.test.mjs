import test from 'node:test';
import assert from 'node:assert/strict';
import { store } from '../src/storage.js';
import { restoreLearning } from '../src/learning.js';

async function load(saved) {
  let raw = JSON.stringify(saved);
  globalThis.window = { localStorage: { getItem: () => raw, setItem: (_, value) => { raw = value; } } };
  await store.init();
  return () => JSON.parse(raw);
}

const history = (age, answered, step, credit = 2) => restoreLearning(age, 'numbers', { answered, step, credit, recent: [true, false] });

test('new players start in 4–5, while returning younger players keep their chosen group and progress', async () => {
  await load({});
  assert.equal(store.age(), 4);
  assert.equal(store.learning('numbers').step, restoreLearning(4, 'numbers').step);
  for (const selected of [0, 3, 4, 5]) {
    const age = selected || 3;
    const learned = history(age, 18, 7);
    await load({ age: selected, learning: { [age]: { numbers: learned } }, cleared: { [age]: { numbers: 3 } } });
    assert.equal(store.age(), age);
    assert.deepEqual(store.learning('numbers'), learned);
    assert.equal(store.cleared('numbers'), 3);
  }
});

test('old 6+ joins 5–6 with its practised tasks, stickers, tutorials and other settings intact', async () => {
  const learned = history(6, 24, 25, 5);
  await load({
    rules: 4, age: 6, game: 'numbers', learning: { 6: { numbers: learned } },
    cleared: { 6: { numbers: 4 } }, tutorials: { pick: { 6: true }, run: { 6: true } },
    character: 'ninja', language: 'es', totalPoints: 100, best: 12,
    highScores: [{ name: 'Ana', score: 12, date: '' }],
  });
  assert.equal(store.age(), 5);
  assert.deepEqual(store.learning(), learned);
  assert.equal(store.cleared(), 4);
  assert.equal(store.knowsMode('pick'), true);
  assert.equal(store.knowsMode('run'), true);
  assert.equal(store.get().character, 'ninja');
  assert.equal(store.get().language, 'es');
  assert.equal(store.get().totalPoints, 100);
  assert.equal(store.get().best, 12);
  assert.equal(store.get().highScores[0].name, 'Ana');
});

test('merging older groups keeps the more practised history per activity without adding mastery credits', async () => {
  const five = history(5, 30, 17, 8), six = history(6, 18, 24, 6);
  const olderShapes = restoreLearning(6, 'shapes', { answered: 40, step: 13, credit: 3 });
  await load({
    age: 5, learning: { 5: { numbers: five }, 6: { numbers: six, shapes: olderShapes } },
    cleared: { 5: { numbers: 5, shapes: 1 }, 6: { numbers: 3, shapes: 7 } },
  });
  assert.deepEqual(store.learning('numbers'), five);
  assert.deepEqual(store.learning('shapes'), olderShapes);
  assert.equal(store.cleared('numbers'), 5);
  assert.equal(store.cleared('shapes'), 7);
  assert.deepEqual(store.get().learning[6].numbers, six, 'original age-six history remains stored');
});

test('migration is saved once; restarting and erasing cannot resurrect old age-six progress', async () => {
  const saved = await load({
    age: 6, learning: { 3: { numbers: history(3, 8, 0) }, 6: { numbers: history(6, 40, 25) } },
    cleared: { 3: { numbers: 2 }, 6: { numbers: 6 } },
  });
  const newer = history(5, 41, 24, 0);
  store.saveLearning('numbers', 5, newer);
  assert.equal(saved().ageGroupsVersion, 1);
  await store.init();
  assert.deepEqual(store.learning('numbers'), newer);
  store.eraseLevels([5]);
  await store.init();
  assert.equal(store.cleared('numbers'), 0);
  assert.deepEqual(store.learning('numbers'), restoreLearning(5, 'numbers'));
  assert.equal(store.get().learning[6].numbers.answered, 0);
  store.update({ age: 3 });
  assert.equal(store.learning('numbers').answered, 8);
  assert.equal(store.cleared('numbers'), 2);
});
