import test from 'node:test';
import assert from 'node:assert/strict';
import { PartyBubbles, PARTY_POP_END, PARTY_POP_START } from '../src/party-rewards.js';
import { Game } from '../src/game.js';
import { CONFIG } from '../src/config.js';
import { store } from '../src/storage.js';

test('bubbles wait for the entrance, expire, and replenish without awarding missed targets', () => {
  const party = new PartyBubbles();
  assert.equal(party.collect(0, PARTY_POP_START - 0.01), -1);
  const old = party.slots[0];
  assert.equal(party.collect(old.id, old.expiresAt), -1);
  party.update(old.expiresAt);
  assert.notEqual(party.slots[0].id, old.id);
  assert.equal(party.collected, 0);
  assert.equal(party.collect(party.slots[0].id, party.slots[0].availableAt), 0);
  assert.equal(party.collected, 1);
});

test('rapid tapping earns one star per bubble with no nine-star cap; duplicate and stale taps earn nothing', () => {
  const party = new PartyBubbles();
  for (let time = 4.3; time < 10; time += 0.25) {
    party.update(time);
    for (const bubble of [...party.slots]) {
      assert(party.collect(bubble.id, time) >= 0);
      for (let i = 0; i < 5; i++) assert.equal(party.collect(bubble.id, time), -1);
    }
  }
  assert(party.collected > 30);
  assert.equal(party.slots.length, 6);
  const before = party.collected;
  party.update(PARTY_POP_END);
  for (const id of [undefined, NaN, -1, 0, party.nextId]) assert.equal(party.collect(id, PARTY_POP_END), -1);
  assert.equal(party.collected, before);
  assert(party.slots.every(bubble => bubble === null));
});

function gameFixture(score = 0) {
  let awards = 0, finishes = 0;
  const game = Object.assign(Object.create(Game.prototype), {
    mode: 'finishing', endless: false, age: 4, score, results: [false],
    learning: { answered: 6 }, finishTimer: 4.3, partyJumpTime: 1,
    partyBubbles: new PartyBubbles(), confettiTimer: 1, dancers: [], popSparks() {},
    events: { onPartyStar() { awards++; }, onRunEnd() { finishes++; } },
  });
  return { game, awards: () => awards, finishes: () => finishes };
}

test('reward taps never change answers or mastery, and cannot award from paused, old or ended parties', () => {
  for (const score of [0, 6]) {
    const { game, awards } = gameFixture(score);
    assert.equal(game.collectPartyBubble(0), true);
    assert.equal(game.collectPartyBubble(0), false);
    game.mode = 'paused';
    assert.equal(game.collectPartyBubble(1), false);
    game.mode = 'running';
    assert.equal(game.collectPartyBubble(1), false);
    game.mode = 'finishing'; game.endless = true;
    assert.equal(game.collectPartyBubble(1), false);
    game.endless = false;
    assert.equal(game.collectPartyBubble(1, new PartyBubbles()), false);
    assert.equal(awards(), 1);
    assert.equal(game.score, score);
    assert.deepEqual(game.results, [false]);
    assert.deepEqual(game.learning, { answered: 6 });
    assert.equal(game.partyBubbles.slots.length, 6);
  }
});

test('the party ends on time with untouched bubbles, or Continue ends early without adding rewards', () => {
  const { game, awards, finishes } = gameFixture();
  game.finishTimer = CONFIG.celebrateTime - 0.1;
  game.updateFinish(0.2);
  assert.equal(game.mode, 'over'); assert.equal(finishes(), 1); assert.equal(awards(), 0);
  assert.equal(game.collectPartyBubble(1), false);
  const early = gameFixture();
  early.game.finishTimer = 5;
  assert.equal(early.game.finishParty(), true);
  assert.equal(early.finishes(), 1); assert.equal(early.awards(), 0);
  assert.equal(early.game.finishParty(), false);
});

test('star collections persist across rounds and activities, stay separate by group, and erase with progress', async () => {
  let raw = JSON.stringify({ age: 4, ageGroupsVersion: 1, totalPoints: 50 });
  globalThis.window = { localStorage: { getItem: () => raw, setItem: (_, value) => { raw = value; } } };
  await store.init();
  for (let i = 0; i < 30; i++) assert.equal(store.collectPartyStar(), i + 1);
  await store.init();
  assert.equal(store.partyStars(), 30);
  assert.equal(store.get().totalPoints, 50);
  store.update({ game: 'fruit' });
  assert.equal(store.partyStars(), 30);
  store.update({ age: 3 });
  assert.equal(store.partyStars(), 0);
  store.collectPartyStar();
  store.eraseLevels([4]);
  await store.init();
  assert.equal(store.partyStars(4), 0);
  assert.equal(store.partyStars(3), 1);
  store.eraseEverything();
  await store.init();
  assert.equal(store.partyStars(3), 0);
});
