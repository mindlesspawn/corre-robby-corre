import test from 'node:test';
import assert from 'node:assert/strict';
import { CASTLE_COLORS } from '../src/castle-colors.js';
import { restoreHome, HOME_IDS } from '../src/home-progress.js';
import { buildConnectedWorld } from '../src/home-scene.js';
import { disposeObject } from '../src/looks.js';
import { store } from '../src/storage.js';

test('existing saves retain original colors and unsupported preferences fall back', () => {
  assert.equal(restoreHome({ earned: 3 }).color, 'default');
  assert.equal(restoreHome({ color: 'unknown' }).color, 'default');
  for (const color of Object.keys(CASTLE_COLORS)) assert.equal(restoreHome({ color }).color, color);
});

test('every character gets block-built castles and independent optional palettes', () => {
  for (const character of HOME_IDS) for (const color of Object.keys(CASTLE_COLORS)) {
    const world = buildConnectedWorld(character, 2, color);
    const castle = world.getObjectByName('block-castle'); assert(castle);
    assert(castle.children.length > 30);
    castle.traverse(node => { if (node.isMesh) { assert.equal(node.geometry.type, 'BoxGeometry'); assert.equal(node.material.map, null); } });
    const expected = CASTLE_COLORS[color]?.stone ?? (character === 'princess' ? '#eee2c5' : '#8aadc7');
    assert.equal(`#${castle.children[0].material.color.getHexString()}`, expected);
    const wall = world.children[1].children.find(node => node.geometry?.parameters.width === .35);
    assert.equal(`#${wall.material.color.getHexString()}`, expected, 'expanded walls use the same choice');
    disposeObject(world);
  }
});

test('pink dinosaur and blue princess preferences persist separately without changing learning progress', async () => {
  let raw = null;
  globalThis.window = { localStorage: { getItem: () => raw, setItem: (_, value) => { raw = value; } } };
  await store.init(); store.earnHomeGift('dino', 4);
  const before = store.characterHome('dino', 4);
  assert(store.changeCastleColor('dino', 'pink', 4));
  assert(store.changeCastleColor('princess', 'blue', 4));
  await store.init();
  assert.equal(store.characterHome('dino', 4).color, 'pink');
  assert.equal(store.characterHome('princess', 4).color, 'blue');
  assert.equal(store.characterHome('dino', 3).color, 'default');
  assert.equal(store.characterHome('ninja', 4).color, 'default');
  assert.equal(store.changeCastleColor('dino', 'bad', 4), false);
  store.earnHomeGift('dino', 4); store.restoreHomeLayout('dino', before, 4);
  assert.equal(store.characterHome('dino', 4).color, 'default');
  assert.equal(store.characterHome('dino', 4).rounds, 2, 'undoing paint does not undo progress');
  assert.equal(store.characterHome('dino', 4).earned, 2);
});
