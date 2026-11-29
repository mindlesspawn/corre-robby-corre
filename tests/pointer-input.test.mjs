import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GamePointerInput } from '../src/pointer-input.js';
import { Game } from '../src/game.js';

function fixture() {
  let time = 1000, answers = 0, bops = 0, moves = 0;
  const game = {
    mode: 'running', inputVersion: 1, inputLocked: false, waitsForChoice: true, row: { age: 1 },
    tapTarget(x, y) { return y < 100 ? null : y > 300 ? { kind: 'character' } : { kind: 'door', lane: x < 100 ? 0 : 1 }; },
    setLane() { answers++; return true; }, tapCharacter() { bops++; return true; }, moveLane() { moves++; },
  };
  const input = new GamePointerInput(game, () => time);
  const event = (x = 50, y = 200, pointerId = 1) => ({ pointerId, clientX: x, clientY: y, button: 0 });
  const tap = (x = 50, y = 200) => { input.down(event(x, y)); input.up(event(x, y)); };
  return { game, input, event, tap, advance(ms) { time += ms; }, counts: () => ({ answers, bops, moves }) };
}

test('background taps never answer; one fresh tap on a settled door does', () => {
  const f = fixture();
  for (let i = 0; i < 20; i++) { f.tap(50, 20); f.advance(80); }
  assert.equal(f.counts().answers, 0);
  f.advance(400); f.tap();
  assert.equal(f.counts().answers, 1);
});

test('rapid taps cannot spill into later questions; a fresh deliberate tap works after the burst', () => {
  const f = fixture();
  f.tap();
  for (let i = 0; i < 40; i++) { f.advance(80); f.game.inputVersion++; f.tap(); }
  assert.equal(f.counts().answers, 1);
  f.advance(400); f.tap();
  assert.equal(f.counts().answers, 2);
});

test('presses begun during entry, feedback, another question or a pause never submit', () => {
  for (const reason of ['entry', 'feedback', 'question', 'pause']) {
    const f = fixture();
    if (reason === 'entry') f.game.row.age = 0;
    if (reason === 'feedback') f.game.inputLocked = true;
    f.input.down(f.event());
    f.game.row.age = 1; f.game.inputLocked = false;
    if (reason === 'question') f.game.inputVersion++;
    if (reason === 'pause') f.game.mode = 'paused';
    f.input.up(f.event());
    assert.equal(f.counts().answers, 0, reason);
  }
});

test('multiple fingers, canceled touches, slides and crossing between targets do not answer', () => {
  for (const type of ['multiple', 'cancel', 'slide', 'cross']) {
    const f = fixture();
    f.input.down(f.event(95));
    if (type === 'multiple') { f.input.down(f.event(50, 200, 2)); f.input.up(f.event(50, 200, 2)); }
    if (type === 'cancel') f.input.cancel(f.event(95));
    if (type === 'slide') f.input.move(f.event(130));
    f.input.up(f.event(type === 'cross' ? 105 : type === 'slide' ? 130 : 95));
    assert.equal(f.counts().answers, 0, type);
    assert.equal(f.counts().moves, 0, 'Pick doors never commits a swipe');
  }
  const f = fixture(); f.game.waitsForChoice = false;
  f.input.down(f.event()); f.input.move(f.event(100)); f.input.up(f.event(100));
  assert.equal(f.counts().moves, 1, 'Run & choose keeps swipe steering');
});

test('model tapping gives a bounded reaction without submitting an answer', () => {
  const f = fixture();
  for (let i = 0; i < 10; i++) { f.tap(50, 400); f.advance(50); }
  assert.equal(f.counts().answers, 0);
  assert.equal(f.counts().bops, 3);
  f.advance(400); f.tap();
  assert.equal(f.counts().answers, 1);
});

test('actual ray tests distinguish doors, hidden signs, gaps and the foreground character', () => {
  const game = Object.assign(Object.create(Game.prototype), {
    mode: 'running', raycaster: new THREE.Raycaster(),
    camera: new THREE.PerspectiveCamera(45, 1, .1, 100),
    canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 600 }) },
    row: { state: 'approach', group: new THREE.Group(), age: 1 },
    character: { root: new THREE.Group() },
  });
  game.camera.position.set(0, 2, 12); game.camera.lookAt(0, 2, 0);
  game.doors = [-2, 0, 2].map(x => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.8, .1)); panel.position.set(x, 1.4, 0);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.8, .1)); sign.position.set(x, 4, 0);
    game.row.group.add(panel, sign);
    return { tapMeshes: [panel], signTarget: sign, signGroup: { visible: true } };
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(.8, 1.5, .5)); body.position.set(0, .75, 3);
  game.character.root.add(body);
  const hit = (x, y, z = 0) => {
    game.camera.updateMatrixWorld();
    const point = new THREE.Vector3(x, y, z).project(game.camera);
    return game.tapTarget((point.x + 1) * 300, (1 - point.y) * 300);
  };
  assert.equal(hit(-2, 1.4).lane, 0);
  assert.equal(hit(2, 4).lane, 2);
  assert.equal(hit(-1, 1.4), null, 'gap between doors');
  assert.equal(hit(-2, -.5), null, 'ground');
  assert.equal(hit(2, 6), null, 'sky');
  assert.equal(hit(0, .75, 3).kind, 'character', 'tapping the runner cannot choose the door behind it');
  game.doors[2].signGroup.visible = false;
  assert.equal(hit(2, 4), null, 'an invisible sign is not a color answer');
  game.row.committed = true;
  assert.equal(hit(-2, 1.4), null, 'passing doors cannot accept a second answer');
});

test('model reactions cannot interrupt answer feedback or change scores', () => {
  let reactions = 0, sounds = 0;
  const game = Object.assign(Object.create(Game.prototype), {
    mode: 'running', inputLocked: false, row: {}, score: 2, results: [true, false],
    character: { react(kind) { assert.equal(kind, 'tap'); reactions++; } }, events: { onCharacterTap() { sounds++; } },
  });
  assert.equal(game.tapCharacter(), true);
  game.row.committed = true;
  assert.equal(game.tapCharacter(), false);
  assert.equal(reactions, 1); assert.equal(sounds, 1); assert.equal(game.score, 2);
  assert.deepEqual(game.results, [true, false]);
});
