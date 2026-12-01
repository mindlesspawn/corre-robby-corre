import test from 'node:test';
import assert from 'node:assert/strict';
import { moveDeck, MOVE_SECONDS, roarOpening, partyMotion, tapTurn } from '../src/character-motion.js';
import { CHARACTERS } from '../src/characters.js';
import { buildCharacter, disposeObject } from '../src/looks.js';
import { Game } from '../src/game.js';
import { tripoMotion } from '../src/model-looks.js';
import * as THREE from 'three';

test('a character tap turns toward the path and returns smoothly without restarting', () => {
  assert.equal(tapTurn(0, MOVE_SECONDS.tap), 0);
  assert.equal(tapTurn(MOVE_SECONDS.tap / 2, MOVE_SECONDS.tap), Math.PI);
  assert.equal(tapTurn(MOVE_SECONDS.tap, MOVE_SECONDS.tap), 0);
  const character = buildCharacter(CHARACTERS[0]);
  const game = Object.assign(Object.create(Game.prototype), { mode: 'running', row: {}, character, events: {} });
  assert.equal(game.tapCharacter(), true);
  character.update(0.6, 4, 0, 0);
  const turn = character.root.children[0].rotation.y;
  assert(turn > 2.5);
  assert.equal(game.tapCharacter(), false);
  character.update(0.1, 4, 0, 0);
  assert(character.root.children[0].rotation.y >= turn, 'The repeated tap did not reset the turn');
  character.react('cheer');
  character.update(0.1, 4, 0, 0);
  assert.notEqual(character.root.children[0].rotation.y, Math.PI, 'Answer feedback can interrupt the optional turn');
  disposeObject(character.root);
});

test('running roars wait for a quiet question and never interrupt teaching or other reactions', () => {
  let speaking = true;
  const moves = [];
  const game = Object.assign(Object.create(Game.prototype), {
    mode: 'running', row: { state: 'approach', age: 3 }, runningRoarIn: 0.1,
    character: { def: { id: 'dino' }, reacting: false, react(move) { moves.push(move); } },
    events: { isSpeaking: () => speaking },
  });
  game.updateRunningPersonality(1);
  assert.deepEqual(moves, []);
  speaking = false;
  game.row.replayHold = true; game.updateRunningPersonality(1);
  assert.deepEqual(moves, []);
  game.row.replayHold = false;
  game.character.reacting = true; game.updateRunningPersonality(1);
  assert.deepEqual(moves, []);
  game.character.reacting = false; game.updateRunningPersonality(0.1);
  assert.deepEqual(moves, ['runRoar']);
  assert(game.runningRoarIn >= 11);
  for (const mode of ['paused', 'finishing', 'over', 'idle', 'tutorial']) {
    game.mode = mode; game.runningRoarIn = 0;
    game.updateRunningPersonality(20);
  }
  assert.deepEqual(moves, ['runRoar']);
});

test('running roar keeps alternating leg strides instead of using the planted victory pose', () => {
  const model = new THREE.Group();
  for (const name of ['L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'Head', 'Spine02']) {
    const bone = new THREE.Bone(); bone.name = name; model.add(bone);
  }
  const animate = tripoMotion(model, 0, 'dinosaur');
  const left = model.getObjectByName('L_Thigh'), right = model.getObjectByName('R_Thigh');
  let min = Infinity, max = -Infinity;
  for (let frame = 1; frame < 120; frame++) {
    animate(1 / 60, 4, { kind: 'runRoar', time: frame / 60, duration: MOVE_SECONDS.runRoar });
    min = Math.min(min, left.rotation.x); max = Math.max(max, left.rotation.x);
    assert(Math.abs(left.rotation.x + right.rotation.x) < 1e-8);
  }
  assert(min < -0.3 && max > 0.3);
});

test('variety uses every move and never repeats at the boundary between shuffled rounds', () => {
  const moves = ['stomp', 'wiggle', 'pounce', 'flip', 'dance', 'bigspin'];
  for (const random of [() => 0, () => 0.9999, Math.random]) {
    const draw = moveDeck(moves, random);
    const result = Array.from({ length: 60 }, draw);
    for (let i = 0; i < result.length; i += moves.length) {
      assert.deepEqual(new Set(result.slice(i, i + moves.length)), new Set(moves));
    }
    assert(result.every((move, i) => i === 0 || move !== result[i - 1]));
  }
});

test('rigged characters vary both tricks and ordinary success reactions', () => {
  for (const id of ['dino', 'princess', 'ninja']) {
    const def = CHARACTERS.find(character => character.id === id);
    const character = buildCharacter(def);
    for (const [kind, moves] of [['trick', def.tricks], ['cheer', def.cheers]]) {
      const sequence = Array.from({ length: moves.length * 3 }, () => character.react(kind));
      assert.deepEqual(new Set(sequence.slice(0, moves.length)), new Set(moves));
      assert(sequence.every((move, i) => i === 0 || move !== sequence[i - 1]));
    }
    disposeObject(character.root);
  }
});

test('every new reaction ends without leaving a tilted or displaced character, including the shape fallback', () => {
  const def = CHARACTERS.find(character => character.id === 'dino');
  for (const kind of Object.keys(MOVE_SECONDS)) {
    const character = buildCharacter(def);
    const played = character.react(kind);
    for (let i = 0; i < Math.ceil((MOVE_SECONDS[played] + 0.25) * 60); i++) character.update(1 / 60, 4, 0, 0);
    const reaction = character.root.children[0];
    const flipper = reaction.children[0];
    assert.deepEqual(reaction.position.toArray(), [0, 0, 0], kind);
    assert.deepEqual(reaction.quaternion.toArray(), [0, 0, 0, 1], kind);
    assert.deepEqual(flipper.quaternion.toArray(), [0, 0, 0, 1], kind);
    assert.deepEqual(character.root.position.toArray(), [0, 0, 0], 'Moves do not choose a lane');
    disposeObject(character.root);
  }
});

test('the big roar winds up, holds the mouth wide, and closes before returning to idle', () => {
  const duration = MOVE_SECONDS.roar;
  assert.equal(roarOpening(0, duration), 0);
  assert.equal(roarOpening(0.3, duration), 0);
  assert.equal(roarOpening(1, duration), 1);
  assert.equal(roarOpening(2, duration), 1);
  assert.equal(roarOpening(duration, duration), 0);
});

test('the dinosaur starts every victory with one full roar, then keeps dancing', () => {
  const def = CHARACTERS.find(character => character.id === 'dino');
  const dancer = buildCharacter(def);
  const roar = buildCharacter(def);
  for (let victory = 0; victory < 2; victory++) {
    dancer.react('party');
    roar.react('roar');
    for (let frame = 0; frame < 150; frame++) {
      dancer.update(1 / 60, 0, 0, 0);
      roar.update(1 / 60, 0, 0, 0);
      assert.deepEqual(dancer.root.children[0].quaternion.toArray(), roar.root.children[0].quaternion.toArray());
      assert.deepEqual(dancer.root.children[0].position.toArray(), roar.root.children[0].position.toArray());
    }
    let dancing = false;
    for (let frame = 150; frame < 1500; frame++) {
      dancer.update(1 / 60, 0, 0, 0);
      if (frame < 180) continue;
      const reaction = dancer.root.children[0];
      assert.equal(reaction.rotation.x, 0, 'The opening roar must not recur during the dance loop');
      dancing ||= reaction.position.length() > 0.01 || Math.abs(reaction.rotation.z) > 0.01;
    }
    assert(dancing);
  }
  disposeObject(dancer.root);
  disposeObject(roar.root);
});

test('the other characters keep their configured trick order', () => {
  for (const id of ['apple']) {
    const def = CHARACTERS.find(character => character.id === id);
    const character = buildCharacter(def);
    const sequence = Array.from({ length: def.tricks.length * 2 }, () => character.react('trick'));
    assert.deepEqual(sequence, [...def.tricks, ...def.tricks]);
    disposeObject(character.root);
  }
});

test('party phrases remain continuous and the cast shares one beat after the roar', () => {
  const cast = CHARACTERS.map(buildCharacter);
  cast.forEach(character => character.react('party'));
  const previous = cast.map(() => null);
  for (let frame = 0; frame < 1200; frame++) {
    const time = (frame + 1) / 60;
    cast.forEach((character, i) => {
      character.update(1 / 60, 0, 0, 0);
      const reaction = character.root.children[0];
      if (time > 3.25 && previous[i]) {
        assert(reaction.position.distanceTo(previous[i]) < 0.025, `${character.def.id}: no abrupt dance reset`);
      }
      previous[i] = reaction.position.clone();
    });
    if (time > 3.25) {
      const bob = cast.map(character => character.root.children[0].position.y / (character.def.id === 'ninja' ? 0.035 : 0.075));
      assert(Math.max(...bob) - Math.min(...bob) < 1e-8, 'Every character lands on the same beat');
    }
  }
  for (const boundary of [3, 5, 7, 9, 11, 13]) {
    const before = partyMotion(boundary - 0.00001), after = partyMotion(boundary + 0.00001);
    for (const key of Object.keys(before)) assert(Math.abs(before[key] - after[key]) < 0.001, key);
  }
  cast.forEach(character => disposeObject(character.root));
});

test('the picker greeting stays active until interrupted, then can return to rest', () => {
  for (const def of CHARACTERS) {
    const character = buildCharacter(def);
    character.react('greet');
    for (let i = 0; i < 660; i++) character.update(1 / 60, 0, 0, 0);
    const reaction = character.root.children[0];
    assert(Math.abs(reaction.rotation.z) > 0.0001, `${def.id} keeps greeting beyond a short wave`);
    character.calm();
    character.update(1 / 60, 0, 0, 0);
    assert.deepEqual(reaction.rotation.toArray().slice(0, 3), [0, 0, 0]);
    disposeObject(character.root);
  }
});
