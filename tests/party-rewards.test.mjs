import test from 'node:test';
import assert from 'node:assert/strict';
import { PartyBubbles, PARTY_POP_END, PARTY_POP_START } from '../src/party-rewards.js';
import { Game } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { store } from '../src/storage.js';

test('bubbles wait for the entrance and only successful pops count', () => {
  const party = new PartyBubbles();
  assert.equal(party.pop(0, PARTY_POP_START - 0.01), -1);
  const old = party.slots[0];
  assert.equal(party.pop(old.id, old.expiresAt), -1);
  assert.equal(party.popped, 0);
  party.update(old.expiresAt);
  assert.notEqual(party.slots[0].id, old.id);
  assert.equal(party.pop(party.slots[0].id, party.slots[0].availableAt), 0);
  assert.equal(party.popped, 1);
  assert.equal(party.collected, undefined);
});

test('rapid tapping keeps popping bubbles; duplicate and stale taps do not replay effects', () => {
  const party = new PartyBubbles();
  let pops = 0;
  for (let time = 4.3; time < PARTY_POP_END; time += 0.25) {
    party.update(time);
    for (const bubble of [...party.slots]) {
      assert(party.pop(bubble.id, time) >= 0); pops++;
      for (let i = 0; i < 5; i++) assert.equal(party.pop(bubble.id, time), -1);
    }
  }
  assert(pops > 30);
  assert.equal(party.slots.length, 6);
  party.update(PARTY_POP_END);
  for (const id of [undefined, NaN, -1, 0, party.nextId]) assert.equal(party.pop(id, PARTY_POP_END), -1);
  assert(party.slots.every(bubble => bubble === null));
  assert.equal(party.popped, pops, 'expired bubbles and duplicate taps never increase the count');
});

function gameFixture(score = 0) {
  let awards = 0, finishes = 0;
  let result;
  const game = Object.assign(Object.create(Game.prototype), {
    mode: 'finishing', endless: false, age: 4, score, results: [false],
    learning: { answered: 6 }, finishTimer: 4.3, partyJumpTime: 1,
    partyBubbles: new PartyBubbles(), confettiTimer: 1, dancers: [], popSparks() {},
    events: { onPartyPop() { awards++; }, onRunEnd(value) { finishes++; result = value; } },
  });
  return { game, awards: () => awards, finishes: () => finishes, result: () => result };
}

test('reward taps never change answers or mastery, and cannot award from paused, old or ended parties', () => {
  for (const score of [0, 6]) {
    const { game, awards } = gameFixture(score);
    assert.equal(game.popPartyBubble(0), true);
    assert.equal(game.popPartyBubble(0), false);
    game.mode = 'paused';
    assert.equal(game.popPartyBubble(1), false);
    game.mode = 'running';
    assert.equal(game.popPartyBubble(1), false);
    game.mode = 'finishing'; game.endless = true;
    assert.equal(game.popPartyBubble(1), false);
    game.endless = false;
    assert.equal(game.popPartyBubble(1, new PartyBubbles()), false);
    assert.equal(awards(), 1);
    assert.equal(game.partyBubbles.popped, 1);
    assert.equal(game.score, score);
    assert.deepEqual(game.results, [false]);
    assert.deepEqual(game.learning, { answered: 6 });
    assert.equal(game.partyBubbles.slots.length, 6);
  }
});

test('the party ends on time with untouched bubbles, or Skip party ends immediately without adding rewards', () => {
  const { game, awards, finishes, result } = gameFixture();
  game.finishTimer = CONFIG.celebrateTime - 0.1;
  game.updateFinish(0.2);
  assert.equal(game.mode, 'over'); assert.equal(finishes(), 1); assert.equal(awards(), 0);
  assert.equal(result().bubblesPopped, 0);
  assert.equal(game.popPartyBubble(1), false);
  const early = gameFixture();
  early.game.finishTimer = 0;
  assert.equal(early.game.finishParty(), true);
  assert.equal(early.finishes(), 1); assert.equal(early.awards(), 0);
  assert.equal(early.result().bubblesPopped, 0);
  assert.equal(early.game.finishParty(), false);
  early.game.updateFinish(30);
  assert.equal(early.finishes(), 1, 'late animation frames cannot bank a skipped party twice');
});

test('results keep this party’s count on skip or timeout, and a new party starts at zero', () => {
  for (const skip of [false, true]) {
    const { game, result, finishes } = gameFixture();
    for (const id of [0, 1, 2]) assert.equal(game.popPartyBubble(id), true);
    if (skip) game.finishParty();
    else game.updateFinish(CONFIG.celebrateTime - game.finishTimer);
    assert.equal(result().bubblesPopped, 3);
    assert.equal(result().score, 0, 'bubbles are separate from learning answers');
    assert.equal(game.popPartyBubble(3), false);
    assert.equal(game.finishParty(), false);
    assert.equal(finishes(), 1);
    game.partyBubbles = new PartyBubbles();
    assert.equal(game.partyBubbles.popped, 0);
    assert.equal(result().bubblesPopped, 3, 'finished results are a snapshot');
  }
});

test('the retired bubble total is not restored or saved; other progress is preserved', async () => {
  let raw = JSON.stringify({ age: 4, ageGroupsVersion: 1, totalPoints: 50, partyStars: { 4: 30 }, cleared: { 4: { numbers: 5 } } });
  globalThis.window = { localStorage: { getItem: () => raw, setItem: (_, value) => { raw = value; } } };
  await store.init();
  assert.equal(store.get().partyStars, undefined);
  assert.equal(store.get().totalPoints, 50);
  assert.equal(store.cleared('numbers'), 5);
  store.update({ game: 'fruit' });
  assert.equal(JSON.parse(raw).partyStars, undefined);
});
