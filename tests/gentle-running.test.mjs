import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Game } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { RUN_PRACTICE, learningQuestion, learnFromAnswer, restoreLearning } from '../src/learning.js';
import { store } from '../src/storage.js';

function runningGame() {
  const answers = [], endings = [], reactions = [];
  const game = Object.assign(Object.create(Game.prototype), {
    row: { group: new THREE.Object3D() }, speed: 5, dancers: [],
    character: { front: 0.5, root: new THREE.Object3D(), calm() {}, react(move) { reactions.push(move); } },
    doors: Array.from({ length: 3 }, () => ({
      panelMaterial: { color: new THREE.Color() }, frameMaterial: { color: new THREE.Color() },
      hinge: new THREE.Object3D(), group: new THREE.Object3D(), signGroup: {},
    })),
    events: { onAnswer(info) { answers.push(info); }, onRunEnd(info) { endings.push(info); } },
    clearDance() {}, resize() {}, setScene() {}, drawSign() {}, placeRow() {}, popSparks() {},
    setRowFade(value) { this.row.fade = value; },
    startDance() { this.row.group.visible = false; },
  });
  game.startRun({ age: 4, playMode: 'run', game: 'numbers' });
  const answer = (correct = true) => {
    const target = game.doorsDone + 1;
    for (let frames = 0; frames < 2000 && game.mode === 'running' && game.doorsDone < target; frames++) {
      if (game.row.question) game.lane = (game.row.question.correctIndex + (correct ? 0 : 1)) % 3;
      game.updateRow(0.02);
    }
    assert.equal(game.doorsDone, target);
  };
  return { game, answer, answers, endings, reactions };
}

test('Run & choose continues beyond six doors, keeps tricks, and survives repeated wrong answers', () => {
  const { game, answer, answers, reactions } = runningGame();
  for (let i = 0; i < 12; i++) answer();
  assert.equal(game.mode, 'running');
  assert.equal(game.score, 12);
  assert.equal(reactions.filter(move => move === 'trick').length, 4);
  for (let i = 0; i < 8; i++) answer(false);
  answer();
  assert.equal(game.mode, 'running');
  assert.equal(game.score, 13);
  assert.equal(game.learning.answered, 21);
  assert.equal(answers.length, 21, 'each contact reports one answer');
  assert.equal(answers.at(-1).total, 21);
  assert.equal(answers.at(-1).playMode, 'run');
  assert.equal(answers.at(-1).continuous, true);
  assert.equal(game.results.length, 6, 'a long session retains only recent feedback');
});

test('speed grows by only 2% over twenty correct answers, eases after misses, caps and restarts gently', () => {
  const { game, answer } = runningGame();
  const initial = game.travelTime();
  for (let i = 0; i < 20; i++) answer();
  assert(Math.abs(initial / game.travelTime() - 1.02) < 1e-9);
  answer(false);
  assert(Math.abs(initial / game.travelTime() - 1.015) < 1e-9);
  for (let i = 0; i < 170; i++) answer();
  assert(Math.abs(initial / game.travelTime() - 1.15) < 1e-9);
  assert.equal(game.results.length, 6);
  game.startRun({ age: 4, playMode: 'run', learning: game.learning });
  assert.equal(game.travelTime(), initial);
  assert.equal(game.learning.answered, 191);
  assert.equal(game.results.length, 0);
});

test('Finish & dance is available after practice, from running or pause, with one full party and accurate totals', () => {
  for (const pause of [false, true]) {
    const { game, answer, endings } = runningGame();
    assert.equal(game.finishContinuousRun(), false);
    for (let i = 0; i < 8; i++) answer(i % 2 === 0);
    if (pause) game.pause();
    const version = game.inputVersion;
    assert.equal(game.finishContinuousRun(), true);
    assert.equal(game.inputVersion, version + 1);
    assert.equal(game.mode, 'finishing');
    assert.equal(game.row.group.visible, false);
    assert.equal(game.finishContinuousRun(), false);
    game.updateFinish(CONFIG.celebrateTime - 0.01);
    assert.equal(game.mode, 'finishing');
    game.updateFinish(0.02);
    assert.equal(game.mode, 'over');
    assert.equal(endings.length, 1);
    assert.equal(endings[0].score, 4);
    assert.equal(endings[0].total, 8);
    assert.equal(endings[0].continuous, true);
    assert.equal(game.finishParty(), false);
  }
  for (const settings of [{ playMode: 'pick' }, { endless: true, playMode: 'run' }]) {
    const { game } = runningGame();
    Object.assign(game, settings, { doorsDone: 8 });
    assert.equal(game.finishContinuousRun(), false);
  }
});

test('run learning introduces isolated trials slowly, advances one step, and helps after misses', () => {
  for (const age of [3, 4, 5]) {
    let state = restoreLearning(age, 'numbers', undefined, 'run');
    const start = state.step, trials = [];
    for (let i = 0; i < RUN_PRACTICE[age]; i++) {
      const q = learningQuestion(age, 'numbers', state, '', 'run');
      if (q.learningStep > start) {
        assert(i >= Math.ceil(RUN_PRACTICE[age] * 0.75));
        if (trials.length) assert(i - trials.at(-1) >= 6);
        trials.push(i);
      }
      assert.equal(state.step, start, 'familiar tasks remain the baseline until enough practice');
      state = learnFromAnswer(age, 'numbers', state, true, q.learningStep, 'run');
    }
    assert(trials.length >= 2);
    assert.equal(state.step, start + 1);
    state = learnFromAnswer(age, 'numbers', state, false, state.step, 'run');
    assert.equal(learningQuestion(age, 'numbers', state, '', 'run').learningStep, start);
    state = learnFromAnswer(age, 'numbers', state, false, start, 'run');
    assert.equal(state.step, start);
  }
});

test('run learning keeps its slower credits across reloads, separate from Pick doors, and erases with its group', async () => {
  let raw = JSON.stringify({ age: 4, ageGroupsVersion: 1, playMode: 'run', totalPoints: 30 });
  globalThis.window = { localStorage: { getItem: () => raw, setItem: (_, value) => { raw = value; } } };
  await store.init();
  let state = store.learning();
  for (let i = 0; i < 30; i++) {
    const q = learningQuestion(4, 'numbers', state, '', 'run');
    state = learnFromAnswer(4, 'numbers', state, true, q.learningStep, 'run');
  }
  store.saveLearning('numbers', 4, state);
  store.saveLearning('numbers', 3, { answered: 2 }, 'run');
  store.saveLearning('numbers', 4, { answered: 7, credit: 7 }, 'pick');
  await store.init();
  assert.equal(store.learning().credit, 30);
  assert.deepEqual(store.learning(), state);
  assert.equal(store.learning('numbers', 'pick').answered, 7);
  assert.equal(store.learning('shapes').answered, 0);
  store.eraseLevels([4]);
  await store.init();
  assert.equal(store.learning().answered, 0);
  assert.equal(store.learning('numbers', 'pick').answered, 0);
  assert.equal(store.get().totalPoints, 30);
  store.update({ age: 3 });
  assert.equal(store.learning().answered, 2);
  store.eraseEverything();
  await store.init();
  assert.equal(store.learning().answered, 0);
});
