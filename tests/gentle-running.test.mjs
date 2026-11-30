import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Game } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { RUN_PRACTICE, learningQuestion, learnFromAnswer, restoreLearning } from '../src/learning.js';
import { store } from '../src/storage.js';
import { PartyBubbles } from '../src/party-rewards.js';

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
    startDance() { this.row.group.visible = false; this.partyBubbles = new PartyBubbles(); },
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

test('correct answers get a full celebration beat, including longer praise, without a second pause', () => {
  for (const speech of [1.08, 1.58, 2.3]) {
    const { game, answer } = runningGame();
    game.events.onAnswer = () => speech;
    answer();
    const question = game.row.question;
    let elapsed = 0;
    while (game.row.question === question && elapsed < 4) { game.updateRow(0.02); elapsed += 0.02; }
    const expected = Math.max(CONFIG.gapAfterCorrect, speech);
    assert(elapsed >= expected - 0.03, 'the next question waits for both praise and the celebration');
    assert(elapsed <= expected + 0.05, `no extra pause after the ${expected}s celebration: ${elapsed}`);
    assert.equal(game.waitForFeedback, false, 'correct answers never wait on an unrelated speech queue');
  }
});

test('Run & choose continues beyond six doors, then celebrates after three total mistakes', () => {
  const { game, answer, answers, reactions } = runningGame();
  for (let i = 0; i < 12; i++) answer();
  assert.equal(game.mode, 'running');
  assert.equal(game.score, 12);
  assert.equal(reactions.filter(move => move === 'trick').length, 4);
  for (let i = 0; i < 2; i++) {
    answer(false);
    answer();
    assert.equal(game.mistakes, i + 1, 'correct answers do not erase a mistake');
    assert.equal(game.mode, 'running');
  }
  answer(false);
  assert.equal(game.mistakes, 3);
  assert.equal(game.mode, 'running');
  assert.equal(game.row.group.visible, true, 'the last answer gets its correction before the party');
  assert.equal(game.row.correct, false);
  assert.equal(game.row.feedbackDelay, CONFIG.gapAfterWrong);
  assert.equal(game.score, 14);
  assert.equal(game.learning.answered, 17);
  assert.equal(answers.length, 17, 'each contact reports one answer');
  assert.equal(answers.at(-1).total, 17);
  assert.equal(answers.at(-1).mistakes, 3);
  assert.equal(answers.at(-1).playMode, 'run');
  assert.equal(answers.at(-1).continuous, true);
  assert.equal(game.results.length, 6, 'a long session retains only recent feedback');
  for (let i = 0; i < 1000 && game.mode === 'running'; i++) game.updateRow(0.02);
  assert.equal(game.mode, 'finishing');
  assert.equal(game.doorsDone, 17, 'the next question never starts');
  assert.equal(game.row.group.visible, false);
  game.finishTimer = 4.3;
  assert.equal(game.popPartyBubble(0), true);
});

test('three misses and zero correct answers still get a party; replay starts with three fresh chances', () => {
  const { game, answer, endings } = runningGame();
  for (let i = 0; i < 3; i++) answer(false);
  for (let i = 0; i < 1000 && game.mode === 'running'; i++) game.updateRow(0.02);
  assert.equal(game.mode, 'finishing');
  assert.equal(game.score, 0);
  assert(game.partyBubbles instanceof PartyBubbles);
  assert.equal(game.finishParty(), true, 'Skip party works immediately');
  assert.equal(game.mode, 'over', 'skipping lands on results, never restarts automatically');
  assert.equal(endings.length, 1);
  assert.equal(endings[0].score, 0);
  assert.equal(endings[0].total, 3);
  assert.equal(game.finishParty(), false);
  game.updateFinish(30);
  assert.equal(endings.length, 1);
  game.startRun({ age: 4, playMode: 'run', learning: game.learning });
  assert.equal(game.mistakes, 0);
  assert.equal(game.runSpeedCredit, 0);
  assert.equal(game.doorsDone, 0);
  assert.equal(game.learning.answered, 3);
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
    for (let i = 0; i < 8; i++) answer(i !== 2 && i !== 5);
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
    assert.equal(endings[0].score, 6);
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
