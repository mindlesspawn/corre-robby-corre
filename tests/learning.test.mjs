import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PRACTICE, learningPath, learningQuestion, learnFromAnswer, restoreLearning } from '../src/learning.js';
import { GAMES } from '../src/questions.js';
import { askText, spokenAnswer, setLanguage } from '../src/text.js';
import { store } from '../src/storage.js';
import { Game } from '../src/game.js';

function answer(age, state, right, game = 'numbers') {
  const q = learningQuestion(age, game, state);
  return learnFromAnswer(age, game, state, right, q.learningStep);
}

test('age sets the starting task; younger ages need more successful practice, across rounds', () => {
  const lengths = [];
  for (const age of [3, 4, 5, 6]) {
    let state = restoreLearning(age, 'numbers');
    const start = state.step;
    let count = 0;
    while (state.step === start && count < 50) { state = answer(age, state, true); count++; }
    assert(count >= PRACTICE[age]);
    assert.equal(state.step, start + 1);
    lengths.push(count);
  }
  assert(lengths.every((n, i) => i === 0 || lengths[i - 1] > n), lengths.join(','));
});

test('a lucky streak cannot skip ahead; the next concept must also be answered correctly', () => {
  let state = restoreLearning(3, 'numbers');
  for (let i = 0; i < 6; i++) state = answer(3, state, true);
  assert.equal(state.step, 0);
  for (let i = 0; i < 100; i++) {
    const q = learningQuestion(3, 'numbers', state);
    state = learnFromAnswer(3, 'numbers', state, q.learningStep === 0, q.learningStep);
  }
  assert.equal(state.step, 0);
});

test('a miss brings review, repeated misses lower difficulty, success can exceed the initial age band', () => {
  let state = restoreLearning(4, 'numbers');
  const start = state.step;
  state = answer(4, state, false);
  assert.equal(state.step, start);
  assert.equal(learningQuestion(4, 'numbers', state).learningStep, start - 1);
  state = answer(4, state, false);
  assert.equal(state.step, start - 1);
  let younger = restoreLearning(3, 'numbers');
  for (let i = 0; i < 400; i++) younger = answer(3, younger, true);
  assert(learningPath('numbers')[younger.step].age > 3);
  for (let i = 0; i < 100; i++) younger = answer(3, younger, false);
  assert.equal(younger.step, 0);
});

test('progress survives reload, stays separate by age and subject, and erases with that age', async () => {
  let saved = JSON.stringify({ age: 3, totalPoints: 72, cleared: { 3: { numbers: 7 } } });
  globalThis.window = { localStorage: { getItem: () => saved, setItem: (_, value) => { saved = value; } } };
  await store.init();
  let state = store.learning('numbers');
  for (let i = 0; i < 9; i++) state = answer(3, state, true);
  store.saveLearning('numbers', 3, state);
  await store.init();
  assert.deepEqual(store.learning('numbers'), state);
  assert.equal(store.learning('shapes').answered, 0);
  assert.equal(store.get().totalPoints, 72);
  assert.equal(store.cleared('numbers'), 7);
  store.update({ age: 4 });
  assert.equal(store.learning('numbers').answered, 0);
  store.saveLearning('numbers', 4, answer(4, store.learning('numbers'), true));
  store.eraseLevels([3]);
  assert.equal(store.learning('numbers').answered, 1);
  store.update({ age: 3 });
  assert.equal(store.learning('numbers').answered, 0);
  store.eraseEverything();
  assert.deepEqual(store.get().learning, {});
});

test('normal answers update learning once, endless answers do not', () => {
  for (const endless of [false, true]) {
    const learning = restoreLearning(4, 'numbers');
    const game = Object.assign(Object.create(Game.prototype), {
      age: 4, gameId: 'numbers', endless, learning, results: [true], events: {},
      row: { question: learningQuestion(4, 'numbers', learning) },
    });
    game.report(true);
    assert.equal(game.learning.answered, endless ? 0 : 1);
  }
});

test('every adaptive task has valid choices; early tasks keep bundled bilingual instructions', async () => {
  try {
    for (const language of ['en', 'es']) {
      setLanguage(language);
      const clips = JSON.parse(await readFile(new URL(`../src/voice/${language}.json`, import.meta.url)));
      for (const id of Object.keys(GAMES)) for (const [step, spec] of learningPath(id).entries()) {
        assert(GAMES[id].plans[spec.age][spec.level]);
        for (let i = 0; i < 12; i++) {
          const q = learningQuestion(id === 'patterns' ? 4 : 3, id, { step });
          assert.equal(q.choices.length, 3);
          assert.equal(new Set(q.choices).size, 3);
          assert.equal(q.choices[q.correctIndex], q.answer);
          // Larger sums already use the device voice; the preschool path stays recorded.
          if (q.kind !== 'add' || q.answer <= 10) {
            assert(clips[askText(q)], `${language}: ${askText(q)}`);
            assert(clips[spokenAnswer(q)], `${language}: ${spokenAnswer(q)}`);
          }
        }
      }
    }
  } finally { setLanguage('en'); }
});
