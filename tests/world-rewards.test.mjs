import test from 'node:test';
import assert from 'node:assert/strict';
import { store } from '../src/storage.js';
import { restoreHome, homeReward, futureHomeReward, homeYard, HOME_SPOTS, chooseHomePiece, moveHomePiece, changeHomeBlock, homePosition, HOME_SLOTS } from '../src/home-progress.js';

test('earned land survives skipping and reload, reveals once, and leaves the decoration gift available', async () => {
  let raw = null;
  globalThis.window = { localStorage: { getItem: () => raw, setItem: (_, value) => { raw = value; } } };
  await store.init();
  for (let round = 1; round <= 9; round++) {
    store.earnHomeGift('dino', 4);
    if (round % 3) continue;
    const reward = homeReward('dino', store.characterHome('dino', 4));
    assert.equal(reward.kind, 'expansion'); assert.equal(reward.yard, round / 3);
    await store.init();
    assert.deepEqual(homeReward('dino', store.characterHome('dino', 4)), reward);
    assert(store.revealHomeExpansion('dino', 4));
    assert.equal(store.revealHomeExpansion('dino', 4), false);
    assert.equal(homeReward('dino', store.characterHome('dino', 4)).kind, 'gift');
  }
  assert.equal(store.characterHome('ninja', 4).expansionsSeen, 0);
  assert.equal(store.characterHome('dino', 3).expansionsSeen, 0);
  store.eraseLevels([4]);
  assert.equal(store.characterHome('dino', 4).expansionsSeen, 0);
});

test('legacy worlds keep their land and creations and earn later projects one at a time', async () => {
  const legacy = { earned: 6, rounds: 24, pieces: [0,1,0,1,0,1], positions: [[-3.6,.2]], blocks: [{yard:3,x:0,z:0,h:0,kind:'rose'}] };
  const restored = restoreHome(legacy);
  assert.equal(restored.earned, 6); assert.equal(restored.expansionsSeen, 3);
  assert.deepEqual(restored.pieces.slice(0,6), legacy.pieces);
  assert.deepEqual(restored.positions[0], legacy.positions[0]);
  assert.deepEqual(restored.blocks, legacy.blocks);
  assert.equal(homeReward('ninja', restored).kind, 'visit');
  let raw = JSON.stringify({age:4, ageGroupsVersion:1, homes:{4:{ninja:legacy}}});
  globalThis.window = {localStorage:{getItem:()=>raw,setItem:(_,value)=>{raw=value;}}};
  await store.init(); store.earnHomeGift('ninja',4);
  assert.equal(store.characterHome('ninja',4).earned,7);
  assert.equal(homeReward('ninja',store.characterHome('ninja',4)).slot,6);
});

test('later decorations occupy their own lawns, can move there, and block overlapping construction', () => {
  let home = restoreHome({earned:HOME_SLOTS,rounds:18});
  for(let slot=0;slot<HOME_SLOTS;slot++) {
    home=chooseHomePiece(home,slot,slot%2); assert(home, `slot ${slot} fits`);
    assert.deepEqual(restoreHome(home),home);
  }
  assert.deepEqual([6,10,14].map(homeYard),[1,2,3]);
  assert.deepEqual(homePosition(home,6),HOME_SPOTS[6]);
  assert.deepEqual(homePosition(home,10),HOME_SPOTS[10], 'same local point is valid on another lawn');
  assert.equal(changeHomeBlock(home,1,HOME_SPOTS[6],'stone'),null);
  const moved=moveHomePiece(home,6,[0,0]); assert(moved);
  assert.deepEqual(homePosition(moved,6),[0,0], 'the castle reservation only applies to the original courtyard');
  assert.equal(futureHomeReward('ninja',home),null);
  assert.equal(futureHomeReward('ninja',restoreHome({rounds:2,earned:2})).kind,'expansion');
});

test('a packed lawn never consumes a gift or silently overlaps blocks', () => {
  const blocks=[];
  for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++)blocks.push({yard:1,x,z,h:0,kind:'stone'});
  const home=restoreHome({earned:7,rounds:7,blocks});
  assert.equal(chooseHomePiece(home,6,0),null);
  assert.equal(home.pieces[6],null);
});
