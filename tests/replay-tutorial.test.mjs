import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Game } from '../src/game.js';
import { CONFIG } from '../src/config.js';

function practiceGame() {
  const game = Object.create(Game.prototype);
  const voice = { busy: false };
  const motion = [];
  Object.assign(game, {
    mode: 'running', age: 3, pace: CONFIG.paces.normal, endless: false, playMode: 'pick',
    gameId: 'colors', level: 0, reached: 0, results: [], speedSteps: 0,
    runnerX: 0, runnerZ: 0, lane: 1, speed: 4, pathOffset: 0,
    character: { front: 0.5, root: new THREE.Object3D(), update(dt, speed) { motion.push(speed); }, calm() {}, react() {} },
    camera: new THREE.PerspectiveCamera(), cameraHome: new THREE.Vector3(),
    shadow: new THREE.Object3D(), sparks: [], dancers: [], shake: 0,
    worldMaterials: { path: { map: { offset: { y: 0 } } } },
    inputLocked: false, gapTimer: 0, doorsDone: 0, score: 0, wrong: 0,
    doors: Array.from({length: 3}, () => ({ panelMaterial: {color: new THREE.Color()}, frameMaterial: {color: new THREE.Color()}, hinge: new THREE.Object3D(), group: new THREE.Object3D(), signGroup: {} })),
    row: { state: 'approach', z: -CONFIG.choiceDistance, age: 1, locked: false, committed: false,
      fade: 1, group: { visible: true }, travelTime: 5,
      question: { kind: 'color', choices: ['red', 'green', 'blue'], correctIndex: 1 } },
    events: { isSpeaking: () => voice.busy },
    resize() {}, setScene() {}, drawSign() {}, popSparks() {},
    placeRow() {}, setRowFade(value) { this.row.fade = value; },
    answeredRight() { this.score++; this.doorsDone++; },
    answeredWrong() { this.wrong++; this.doorsDone++; this.row.state = 'pushing'; },
  });
  const advance = (seconds) => {
    for (let left = seconds; left > 0.00001; left -= 0.02) {
      if (game.mode !== 'paused') game.update(Math.min(0.02, left));
    }
  };
  return { game, voice, advance, motion };
}

test('every regular age and pace waits indefinitely while the path and character keep running', () => {
  for (const age of [3, 4, 5, 6]) for (const pace of Object.values(CONFIG.paces)) {
    const { game, advance, motion } = practiceGame();
    Object.assign(game, { age, pace });
    game.nextQuestion();
    const question = game.row.question;
    const z = game.row.z;
    advance(120);
    assert.equal(game.row.z, z);
    assert.equal(game.row.question, question);
    assert.equal(game.row.locked, false);
    assert.equal(game.score, 0);
    assert.equal(game.wrong, 0);
    assert.equal(game.doorsDone, 0);
    assert(motion.every(speed => speed > 0));
    assert.notEqual(game.worldMaterials.path.map.offset.y, 0);
  }
});

test('a deliberate same-lane tap runs through that answer exactly once and the next question waits', () => {
  const { game, advance } = practiceGame();
  advance(30);
  assert.equal(game.score, 0, 'standing in the right lane is not an answer');
  assert.equal(game.setLane(1), true);
  assert.equal(game.score, 0, 'feedback waits until the runner reaches the door');
  assert.equal(game.setLane(0), false, 'a second tap cannot replace a committed answer');
  assert.equal(game.replayQuestion(), false);
  advance(5);
  assert.equal(game.score, 1);
  assert.equal(game.doorsDone, 1);
  assert.equal(game.row.committed, false);
  assert.equal(game.inputLocked, false);
  const z = game.row.z;
  advance(30);
  assert.equal(game.row.z, z);
  assert.equal(game.score, 1, 'no choice carries over to the next question');
});

test('tap and keyboard commit the chosen lane, including a wrong answer', () => {
  for (const input of ['tap', 'keyboard']) {
    const { game, advance } = practiceGame();
    assert.equal(input === 'tap' ? game.setLane(0, input) : game.moveLane(-1, input), true);
    assert.equal(game.lane, 0);
    assert.equal(game.inputLocked, true);
    advance(0.3);
    assert(game.runnerX < -1.9, 'runner has time to move before reaching the door');
    assert.equal(game.doorsDone, 0);
    advance(5);
    assert.equal(game.wrong, 1);
    assert.equal(game.score, 0);
    assert.equal(game.doorsDone, 1);
    advance(30);
    assert.equal(game.wrong, 1);
  }
});

test('replaying with silent, busy or stuck speech keeps the question untimed and runner moving', () => {
  for (const busy of [false, true]) {
    const { game, voice, advance } = practiceGame();
    voice.busy = busy;
    const question = game.row.question;
    for (let i = 0; i < 3; i++) {
      assert.equal(game.replayQuestion(), true);
      advance(15);
      assert.equal(game.row.z, -CONFIG.choiceDistance);
      assert.equal(game.row.question, question);
      assert.equal(game.doorsDone, 0);
      assert(game.speed > 0);
    }
    assert.equal(game.setLane(1), true, 'a stuck voice does not block a choice');
    advance(3);
    assert.equal(game.score, 1);
  }
});

test('pause preserves both waiting and committed choices; reset removes a pending choice', () => {
  for (const committed of [false, true]) {
    const { game, advance } = practiceGame();
    if (committed) game.setLane(1);
    advance(0.3);
    const z = game.row.z;
    assert.equal(game.pause(), true);
    assert.equal(game.setLane(0), false);
    assert.equal(game.replayQuestion(), false);
    advance(10);
    assert.equal(game.row.z, z);
    assert.equal(game.score, 0);
    game.resume();
    advance(3);
    assert.equal(game.score, committed ? 1 : 0);
    game.resetRun();
    assert.equal(game.row.committed, false);
    assert.equal(game.row.state, 'none');
    assert.equal(game.inputLocked, false);
  }
});

test('endless still approaches and scores automatically, and allows changing lanes before contact', () => {
  const { game, advance } = practiceGame();
  game.endless = true;
  game.endlessTravel = 5;
  assert.equal(game.replayQuestion(), false);
  assert.equal(game.setLane(0), true);
  assert.equal(game.setLane(1), true);
  assert.equal(game.row.committed, false);
  assert.equal(game.inputLocked, false);
  advance(3);
  assert.equal(game.score, 1);
});

test('practice advances only after a real lane-changing tap and swipe; arrows also work', () => {
  for (const keyboard of [false, true]) {
    const { game } = practiceGame();
    game.mode = 'tutorial';
    game.playMode = 'run';
    game.tutorialStep = 'tap';
    const steps = [];
    game.events.onTutorialStep = (step) => steps.push(step);
    assert.equal(game.setLane(1), false);
    game.moveLane(-1);
    assert.equal(game.tutorialStep, 'tap');
    game.setLane(2, keyboard ? 'keyboard' : 'tap');
    assert.equal(game.tutorialStep, 'swipe');
    game.setLane(1, 'tap');
    assert.equal(game.tutorialStep, 'swipe');
    game.moveLane(-1, keyboard ? 'keyboard' : 'swipe');
    assert.deepEqual(steps, ['swipe', 'done']);
    assert.equal(game.score, 0);
    assert.equal(game.doorsDone, 0);
    assert.equal(game.row.committed, false);
  }
});

test('success gets a celebration beat; mistakes keep the highlighted doors until the explanation finishes', () => {
  for (const correct of [true, false]) {
    const { game, voice, advance } = practiceGame();
    game.answeredRight = Game.prototype.answeredRight;
    game.answeredWrong = Game.prototype.answeredWrong;
    voice.busy = true;
    let next = 0;
    game.events.onQuestion = () => next++;
    game.setLane(correct ? 1 : 0);
    advance(0.6);
    assert.equal(next, 0, 'feedback has time to land before the next question');
    advance(1.2);
    assert.equal(game.doorsDone, 1);
    if (correct) {
      assert.equal(next, 0, 'the celebration is not rushed into another question');
      advance(1);
      assert.equal(next, 1, 'correct answers still progress even if speech is stuck');
    }
    if (!correct) {
      const correctionZ = game.row.z;
      advance(2);
      assert.equal(next, 0, 'still listening to the correction');
      assert.equal(game.row.group.visible, true);
      assert.equal(game.row.fade, 1, 'the marked answer stays fully visible');
      assert.equal(game.row.z, correctionZ, 'doors stay in view while the character keeps moving');
      voice.busy = false;
      advance(2.5);
      assert.equal(next, 1);
    }
  }
});

test('muted corrections still teach visually, and a stuck voice cannot freeze the round', () => {
  for (const speaking of [false, true]) {
    const { game, voice, advance, motion } = practiceGame();
    game.answeredWrong = Game.prototype.answeredWrong;
    voice.busy = speaking;
    let next = 0;
    game.events.onQuestion = () => next++;
    game.setLane(0);
    for (let elapsed = 0; game.doorsDone === 0 && elapsed < 5; elapsed += 0.02) advance(0.02);
    assert.equal(game.doorsDone, 1);
    const z = game.row.z;
    advance(1.7);
    assert.equal(game.row.z, z);
    assert.equal(game.row.fade, 1);
    assert.equal(next, 0);
    assert(motion.some(speed => speed > 0), 'running animation continues during the lesson');
    advance(CONFIG.maxWaitForVoice + 3);
    assert.equal(next, 1, 'the single bounded correction ends even if voice stays busy');
  }
});

test('Run & choose automatically approaches, permits lane changes, and replay grants fresh time', () => {
  const { game, voice, advance } = practiceGame();
  game.playMode = 'run';
  game.nextQuestion();
  assert.equal(game.row.z, -CONFIG.runSpawnDistance);
  const first = game.row.z;
  advance(1);
  assert(game.row.z > first);
  game.setLane(0);
  game.setLane(2);
  assert.equal(game.inputLocked, false);
  assert.equal(game.row.committed, false);
  voice.busy = true;
  assert.equal(game.replayQuestion(), true);
  const held = game.row.z;
  advance(2);
  assert.equal(game.row.z, held);
  voice.busy = false;
  game.setLane(game.row.question.correctIndex);
  advance(game.thinkingTime(game.row.question) + 0.2);
  assert.equal(game.score, 1);
});

test('Pick doors practice teaches a deliberate choice and passage without asking for a swipe or awarding points', () => {
  const { game, advance } = practiceGame();
  const steps = [];
  game.events.onTutorialStep = step => steps.push(step);
  game.startTutorial({playMode: 'pick'});
  advance(15);
  assert.equal(game.tutorialStep, 'tap');
  assert.equal(game.row.z, -CONFIG.choiceDistance);
  assert(game.speed > 0);
  assert.equal(game.setLane(game.lane), true);
  advance(2);
  assert.deepEqual(steps, ['tap', 'through', 'done']);
  assert.equal(game.score, 0);
  assert.equal(game.doorsDone, 0);
});

test('a ten-object lesson holds the marked doors past the ordinary voice limit but remains bounded', () => {
  const { game, voice, advance } = practiceGame();
  game.answeredWrong = Game.prototype.answeredWrong;
  game.events.teachingSeconds = () => 22;
  voice.busy = true;
  let next = 0; game.events.onQuestion = () => next++;
  game.setLane(0);
  for (let elapsed = 0; !game.doorsDone && elapsed < 5; elapsed += 0.02) advance(0.02);
  const z = game.row.z;
  advance(9);
  assert.equal(game.row.z, z); assert.equal(game.row.fade, 1); assert.equal(next, 0);
  advance(16);
  assert.equal(next, 1, 'a failed lesson cannot freeze progression forever');
});

test('Run & choose help holds the gates throughout a long count and then renews thinking time', () => {
  const { game, voice, advance } = practiceGame();
  game.playMode = 'run'; game.nextQuestion();
  game.events.teachingSeconds = () => 22; voice.busy = true;
  assert.equal(game.replayQuestion(), true);
  const z = game.row.z; advance(9); assert.equal(game.row.z, z);
  voice.busy = false; advance(0.02);
  assert.equal(game.row.replayHold, false); assert.equal(game.doorsDone, 0);
});

test('consecutive misses each keep their answer visible, even with the runner already at the back', () => {
  const { game, voice, advance } = practiceGame();
  game.answeredWrong = Game.prototype.answeredWrong;
  game.nextQuestion();
  game.setLane((game.row.question.correctIndex + 1) % 3);
  advance(8);
  assert.equal(game.doorsDone, 1);
  assert.equal(game.row.state, 'approach');
  assert(game.runnerZ > 2.8, 'the previous miss has pushed the runner back');
  voice.busy = true; game.events.teachingSeconds = () => 22;
  game.setLane((game.row.question.correctIndex + 1) % 3);
  for (let elapsed = 0; game.doorsDone < 2 && elapsed < 5; elapsed += 0.02) advance(0.02);
  const z = game.row.z;
  advance(8);
  assert.equal(game.doorsDone, 2);
  assert.equal(game.row.state, 'pushing');
  assert.equal(game.row.z, z); assert.equal(game.row.fade, 1);
});
