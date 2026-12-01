// Menus, buttons, saving, sounds, and the voice. The 3D game itself is in game.js.

// The rounded letters, bundled with the game so they also work with no internet.
import '@fontsource-variable/fredoka';
import './style.css';
import { AGE_GROUPS, COLORS, CONFIG, roundRules } from './config.js';
import { CHARACTERS } from './characters.js';
import { Game } from './game.js';
import { GamePointerInput } from './pointer-input.js';
import { PARTY_POP_START, PARTY_POP_END } from './party-rewards.js';
import { HOME_ITEMS, HOME_THEMES, nextHomeGift, homeReward, futureHomeReward, homeYard, courtyardCount, BLOCK_KINDS } from './home-progress.js';
import { CASTLE_COLORS } from './castle-colors.js';
import { HomeView, homeThumbnail } from './home-view.js';
import { createVariety } from './variety.js';
import { countableQuestion } from './count-along.js';
import { renderThumbnails } from './looks.js';
import { preloadModels } from './model-looks.js';
import { SCENERY } from './scenery.js';
import { ADVENTURE_TOWER } from './block-buildings.js';
import { previewCharacter, stopCharacterPreview, selectCharacterPreview } from './character-preview.js';
import { faceParts, faceSpot } from './faces.js';
import { emojiPicture, preloadEmoji, withPictures, write } from './emoji.js';
import { FINGERS, GAMES, ITEMS, LEVELS, SHAPES, THINGS, gamesFor, stickerFor } from './questions.js';
import { store } from './storage.js';
import { hasNativeTips, nativeApp, makeTipSession } from './tips.js';
import { setMuted, setSoundVolumes, voiceLevel, sfx, unlockAudio } from './audio.js';
import { AUDIO_DEFAULTS } from './audio-settings.js';
import { setMusic, setMusicSpeed, setMusicVolume, wakeMusic } from './music.js';
import {
  canSpeak,
  countObjects,
  preloadCounting,
  isSpeaking,
  onVoicesChanged,
  preloadSpeech,
  speechSeconds,
  setSpeechLanguage,
  setSpeechMuted,
  setSpeechVolume,
  speak,
  stopSpeaking,
  voiceState,
} from './speech.js';
import { LANGUAGES, answerText, countingAnswerText, askText, getLanguage, nameOf, setLanguage, spokenAnswer, t } from './text.js';

const $ = (id) => document.getElementById(id);

for (const container of document.querySelectorAll('[data-volume-controls]')) {
  container.append($('volume-controls-template').content.cloneNode(true));
}

const el = {
  canvas: $('scene'),
  hud: $('hud'),
  score: $('score'),
  scorePill: $('score').parentElement,
  question: $('question'),
  ask: $('ask'),
  progress: $('progress'),
  hint: $('hint'),
  mute: $('btn-mute'),
  soundStart: $('btn-sound-start'),
  soundDialog: $('sound-dialog'),
  muteButtons: [...document.querySelectorAll('.mute-button')],
  volumeSliders: [...document.querySelectorAll('.volume-slider')],
  languages: $('languages'),
  paces: $('paces'),
  playModes: $('play-modes'),
  voiceNote: $('voice-note'),
  title: $('title'),
  stats: $('stats'),
  characters: $('characters'),
  unlockNote: $('unlock-note'),
  games: $('games'),
  ages: $('ages'),
  levels: $('levels'),
  overLevel: $('over-level'),
  overSticker: $('over-sticker'),
  wow: $('wow'),
  overTitle: $('over-title'),
  overStars: $('over-stars'),
  overScore: $('over-score'),
  overUnlock: $('over-unlock'),
  overUnlockImg: $('over-unlock-img'),
  overUnlockText: $('over-unlock-text'),
  overButtons: $('over-buttons'),
  nameForm: $('name-form'),
  nameInput: $('name-input'),
  scoreList: $('score-list'),
  scoreEmpty: $('score-empty'),
};

const SCREENS = ['language', 'start', 'activities', 'settings', 'support', 'over', 'scores', 'pause', 'tutorial', 'world'];

let game = null;
let thumbs = {};
let screen = 'start';
let lastScore = 0;
let runGame = CONFIG.game; // the game the current run is playing
let runLevel = 0; // the level the current run is playing (0 is the first)
let runResults = []; // right and wrong so far in this run
let runEndless = false; // true while playing (or having just played) an endless run
let runContinuous = false;
let runCharacter = 'apple';
let homeView = null;
let worldCharacter = 'apple';
let worldAge = CONFIG.age;
let worldSlot = 0;
let worldReturn = 'start';
let worldChoicesOpen = false, worldMoving = false, worldMessageTimer, lastWorldVoice = -Infinity;
let worldBuilding = false, worldPainting = false, worldBlockKind = 'stone', worldUndo = [];
let worldJustPlaced = null;
const answerPraise = createVariety(), buildPraise = createVariety(), buildMessage = createVariety(), changeMessage = createVariety();
let currentQuestion = null;
let tutorialStartsRun = false;
const partyReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const tips = makeTipSession(renderTips);
let supportDestination = 'support';
let worldDemoTimer, worldDemoSeen = false;
function showWorldDemo() {
  if (worldBuilding) return;
  const point = homeView?.screenPoint(worldSlot);
  if (!point || partyReducedMotion.matches) return;
  const demo = $('world-demo');
  demo.style.left = `${point.x}px`; demo.style.top = `${point.y}px`;
  demo.hidden = false; replay(demo, 'demonstrating');
  clearTimeout(worldDemoTimer); worldDemoTimer = setTimeout(() => { demo.hidden = true; }, 2400);
}

const pick = (list) => list[Math.floor(Math.random() * list.length)];

// --- Screens -----------------------------------------------------------------

function show(name) {
  if (screen === 'play' && name !== 'play') stopTeaching();
  if (screen === 'world' && name !== 'world') {
    clearTimeout(worldDemoTimer); $('world-demo').hidden = true;
    clearTimeout(worldMessageTimer); $('world-celebration').hidden = true;
    homeView?.close(); homeView = null; $('world-stage').replaceChildren();
  }
  if (game) game.suspendRendering = name === 'world';
  const inParty = name === 'play' && game?.mode === 'finishing' && !game.endless;
  $('party-controls').hidden = !inParty;
  el.scorePill.hidden = inParty;
  el.hud.classList.toggle('partying', inParty);
  if (name === 'start' || name === 'over' || (name === 'play' && game?.mode === 'running')) $('dance-title').hidden = true;
  if (screen === 'support' && name !== 'support') tips.close();
  for (const id of SCREENS) $(`screen-${id}`).hidden = id !== name;
  el.hud.hidden = name !== 'play' && (name !== 'pause' || game?.modeBeforePause === 'tutorial');
  screen = name;
}

function replay(element, className) {
  element.classList.remove(className);
  void element.offsetWidth; // restarts the animation
  element.classList.add(className);
}

function tag(name, className, text) {
  const node = document.createElement(name);
  if (className) node.className = className;
  // Any emoji in the text is shown as its picture (see emoji.js).
  if (text !== undefined) node.append(...withPictures(text));
  return node;
}

// --- Start screen --------------------------------------------------------------

const isUnlocked = (def, totalPoints) => totalPoints >= def.unlockAt;

function currentCharacter() {
  const { character, totalPoints } = store.get();
  const saved = CHARACTERS.find((def) => def.id === character);
  if (saved && isUnlocked(saved, totalPoints)) return saved;
  return CHARACTERS.find((def) => isUnlocked(def, totalPoints)) ?? CHARACTERS[0];
}

function unlockMessage(def, totalPoints) {
  return t.toUnlock(def.unlockAt - totalPoints, nameOf(def));
}

function renderCharacters() {
  stopCharacterPreview();
  const { totalPoints } = store.get();
  const current = currentCharacter();

  const nextLocked = CHARACTERS.filter((def) => !isUnlocked(def, totalPoints)).sort(
    (a, b) => a.unlockAt - b.unlockAt,
  )[0];
  // With nothing left to unlock, the line about unlocking is hidden.
  el.unlockNote.hidden = !nextLocked;
  write(el.unlockNote, nextLocked ? unlockMessage(nextLocked, totalPoints) : '');

  el.characters.replaceChildren(
    ...CHARACTERS.map((def) => {
      const unlocked = isUnlocked(def, totalPoints);
      const card = tag('button', 'character');
      card.type = 'button';
      card.dataset.id = def.id;
      if (!unlocked) card.classList.add('locked');
      if (def === current) card.classList.add('selected');
      card.setAttribute('aria-pressed', String(def === current));
      card.setAttribute('aria-label', unlocked ? nameOf(def) : t.lockedLabel(nameOf(def), def.unlockAt));

      if (thumbs[def.id]) {
        const img = tag('img');
        img.src = thumbs[def.id];
        img.alt = '';
        card.append(img);
      }
      card.append(tag('span', '', unlocked ? nameOf(def) : `🔒 ${def.unlockAt} ⭐`));

      if (unlocked) {
        card.addEventListener('pointerenter', event => {
          if (event.pointerType === 'mouse') previewCharacter(card, def);
        });
        card.addEventListener('pointerleave', () => stopCharacterPreview(card));
        card.addEventListener('focus', () => previewCharacter(card, def));
        card.addEventListener('blur', () => stopCharacterPreview(card));
      }

      card.addEventListener('click', () => {
        if (!unlocked) {
          replay(card, 'nudge');
          write(el.unlockNote, unlockMessage(def, store.get().totalPoints));
          return;
        }
        store.update({ character: def.id });
        game.setCharacter(def);
        renderStart();
      });
      return card;
    }),
  );
  selectCharacterPreview(el.characters.querySelector(`[data-id="${current.id}"]`), current);
}

// The game picker: numbers, colors, and whatever is added to src/questions.js.
function renderGames() {
  const current = store.game();
  const list = gamesFor(store.age());
  el.games.style.setProperty('--count', String(list.length));
  // Five games fit one row of narrow tiles; more than that go in rows of four.
  el.games.classList.toggle('five', list.length === 5);
  el.games.classList.toggle('many', list.length > 5);
  el.games.replaceChildren(
    ...list.map((id) => {
      const button = tag('button', 'game-btn');
      button.append(tag('span', 'game-icon', GAMES[id].icon), tag('span', '', t.games[id] ?? id));
      button.type = 'button';
      button.dataset.game = id;
      button.classList.toggle('selected', id === current);
      button.setAttribute('aria-pressed', String(id === current));
      button.addEventListener('click', () => {
        store.update({ game: id });
        renderStart();
        show('start');
      });
      return button;
    }),
  );
}

// Each age group sets a starting point and keeps its own adaptive progress.
function renderAges() {
  const current = store.age();
  el.ages.replaceChildren(
    ...AGE_GROUPS.map((age) => {
      const button = tag('button', 'age-btn', t.ages[age] ?? String(age));
      button.type = 'button';
      button.classList.toggle('selected', age === current);
      button.setAttribute('aria-pressed', String(age === current));
      button.addEventListener('click', () => {
        store.update({ age });
        renderStart();
      });
      return button;
    }),
  );
}

// Scenery changes with completed practice. It never selects the learning difficulty.
function currentLevel() {
  return Math.floor(store.learning().answered / 6) % LEVELS;
}

// The selected character's place is a single child-friendly destination.
function renderLevels() {
  const current = currentLevel();
  const def = currentCharacter(), reward = homeReward(def.id, store.characterHome(def.id)), ready = reward && reward.kind !== 'visit';
  const button = tag('button', `world-entry${ready ? ' has-gift' : ''}`);
  button.type = 'button'; button.id = 'btn-world';
  const picture = tag('img'); picture.src = ready ? './art/ui/gift.svg' : './art/ui/home.svg'; picture.alt = '';
  button.append(picture, tag('span', '', ready ? t.openGift : t.myWorld));
  button.setAttribute('aria-label', `${ready ? t.openGift : t.myWorld}: ${nameOf(def)}`);
  button.addEventListener('click', () => openWorld(def.id));
  el.levels.hidden = false; el.levels.setAttribute('aria-label', t.myWorld);
  el.levels.replaceChildren(button);
  if (game?.mode === 'idle') game.setScene(store.game(), current);
}

function openWorld(character = currentCharacter().id, age = store.age()) {
  worldCharacter = character; worldAge = age; worldReturn = screen === 'over' ? 'over' : 'start';
  const def = CHARACTERS.find(c => c.id === character);
  if (!def) return;
  stopSpeaking(); stopCharacterPreview();
  const home = store.characterHome(character, age), next = nextHomeGift(home);
  const expansion = homeReward(character, home)?.kind === 'expansion' ? homeReward(character, home) : null;
  worldSlot = next >= 0 ? next : Math.max(0, home.pieces.findIndex(piece => piece !== null));
  worldChoicesOpen = next >= 0 && !expansion; worldMoving = false; worldJustPlaced = null;
  worldBuilding = false; worldPainting = false; worldUndo = [];
  $('world-title').textContent = HOME_THEMES[character][getLanguage()];
  $('screen-world').style.setProperty('--world-sky', HOME_THEMES[character].sky);
  show('world');
  try {
    homeView = new HomeView($('world-stage'), def, slot => {
      if (slot === 'character') sfx.bop();
      else {
        worldSlot = slot; worldJustPlaced = null;
        worldChoicesOpen = store.characterHome(worldCharacter, worldAge).pieces[slot] === null;
        worldPainting = false; worldMoving = !worldChoicesOpen; homeView.setMoveMode(worldMoving ? slot : null);
        worldSound(slot); renderWorldChoices();
        if (worldMoving) requestAnimationFrame(showWorldDemo);
      }
    }, (slot, position) => {
      const before = store.characterHome(worldCharacter, worldAge);
      if (!store.moveHomePiece(worldCharacter, slot, position, worldAge)) return;
      rememberWorldLayout(before);
      worldSlot = slot; worldMoving = false; worldChoicesOpen = false; worldJustPlaced = null;
      sfx.tap(); renderWorldChoices();
    }, (yard, point, kind) => {
      const before = store.characterHome(worldCharacter, worldAge);
      if (!store.changeHomeBlock(worldCharacter, yard, point, kind, worldAge)) return;
      rememberWorldLayout(before);
      homeView.setHome(store.characterHome(worldCharacter, worldAge));
      sfx.tap(); renderWorldChoices();
    });
    homeView.renderer.domElement.setAttribute('aria-label', `${HOME_THEMES[character][getLanguage()]}. ${t.worldTouch}`);
    homeView.setHome(home);
    if (expansion) {
      homeView.setYard(expansion.yard);
      store.revealHomeExpansion(character, age);
      sfx.unlock(); worldMessage(t.newLand);
    } else if (next >= 6) homeView.setYard(homeYard(next));
  } catch {
    homeView?.close(); homeView = null;
    const portrait = tag('img', 'world-fallback'); portrait.src = thumbs[character] || './art/ui/home.svg'; portrait.alt = nameOf(def);
    $('world-stage').replaceChildren(portrait);
  }
  renderWorldChoices();
  if (!worldDemoSeen && home.pieces.some(piece => piece !== null)) {
    worldDemoSeen = true; requestAnimationFrame(showWorldDemo);
  }
  preloadSpeech(t.worldPraise);
}

function worldSound(slot) {
  const choice = store.characterHome(worldCharacter, worldAge).pieces[slot];
  const id = HOME_THEMES[worldCharacter].projects[slot]?.[choice];
  const kind = HOME_ITEMS[id]?.kind;
  if (kind === 'pond' || kind === 'fountain' || kind === 'ball') sfx.bubble();
  else if (kind === 'drums') sfx.bop();
  else sfx.move();
}

function worldMessage(text) {
  clearTimeout(worldMessageTimer);
  const message = $('world-celebration'); message.textContent = text; message.hidden = false;
  replay(message, 'appear');
  worldMessageTimer = setTimeout(() => { message.hidden = true; }, 1900);
}

function closeWorld() {
  stopSpeaking();
  if (worldReturn === 'start') renderStart();
  else renderRewardGift();
  show(worldReturn);
}

function rememberWorldLayout(home) {
  worldUndo.push({ color: home.color, blocks: home.blocks, pieces: home.pieces, positions: home.positions });
  if (worldUndo.length > 30) worldUndo.shift();
}

function renderWorldChoices() {
  const home = store.characterHome(worldCharacter, worldAge);
  const ready = nextHomeGift(home);
  const built = home.pieces[worldSlot] !== null;
  homeView?.select(worldMoving ? worldSlot : null);
  $('world-status').textContent = home.earned === 0 ? t.worldStart : worldMoving ? t.worldPlace : !built ? (worldChoicesOpen ? t.worldChoose : t.worldStart)
    : worldJustPlaced ? t.giftPlaced(HOME_ITEMS[worldJustPlaced][getLanguage()]) : t.worldTouch;
  $('world-tools').hidden = !built || (!worldMoving && !worldChoicesOpen);
  $('btn-world-change').setAttribute('aria-expanded', String(worldChoicesOpen));
  const changePictures = HOME_THEMES[worldCharacter].projects[worldSlot].map(id => {
    const img = tag('img'); img.alt = ''; img.src = homeView?.thumbnail(id) || './art/ui/change.svg'; return img;
  });
  $('btn-world-change').replaceChildren(...changePictures, tag('span', '', t.worldChange));
  $('btn-world-move').hidden = !homeView || !worldMoving;
  $('btn-world-move').setAttribute('aria-pressed', String(worldMoving));
  $('world-choices').hidden = home.earned === 0 || !worldChoicesOpen;
  $('world-choices').replaceChildren(...(home.earned === 0 ? [] : HOME_THEMES[worldCharacter].projects[worldSlot].map((id, choice) => {
    const item = HOME_ITEMS[id], button = tag('button', 'world-choice'); button.type = 'button';
    button.setAttribute('aria-pressed', String(home.pieces[worldSlot] === choice));
    button.setAttribute('aria-label', item[getLanguage()]);
    if (homeView) {
      const image = tag('img'); image.src = homeView.thumbnail(id); image.alt = ''; button.append(image);
    } else button.append(emojiPicture(item.icon));
    button.append(tag('span', '', item[getLanguage()]));
    if (!built) button.append(tag('span', 'world-place-label', t.placeGift));
    button.addEventListener('click', () => {
      const before = store.characterHome(worldCharacter, worldAge), fresh = before.pieces[worldSlot] === null;
      if (before.pieces[worldSlot] === choice) {
        homeView?.react(worldSlot); worldSound(worldSlot); worldChoicesOpen = false; renderWorldChoices(); return;
      }
      if (!store.placeHomePiece(worldCharacter, worldSlot, choice, worldAge)) { worldMessage(t.worldMakeRoom); return; }
      rememberWorldLayout(before);
      homeView?.setHome(store.characterHome(worldCharacter, worldAge), worldSlot);
      homeView?.react(worldSlot, fresh);
      worldChoicesOpen = false; worldMoving = false;
      worldJustPlaced = fresh ? id : null;
      if (fresh) {
        sfx.unlock(); worldMessage(buildMessage(t.worldMade));
        if (performance.now() - lastWorldVoice > 2200 && !isSpeaking()) { speak(buildPraise(t.worldPraise)); lastWorldVoice = performance.now(); }
      } else { worldSound(worldSlot); worldMessage(changeMessage(t.worldChanged)); }
      renderWorldChoices();
      if (fresh && homeView) { worldDemoSeen = true; requestAnimationFrame(showWorldDemo); }
    });
    return button;
  })));
  $('world-built').replaceChildren(...home.pieces.flatMap((choice, slot) => {
    if (choice === null) return [];
    const id = HOME_THEMES[worldCharacter].projects[slot][choice];
    const button = tag('button', 'world-piece-tab'); button.type = 'button';
    button.setAttribute('aria-label', HOME_ITEMS[id][getLanguage()]);
    button.setAttribute('aria-pressed', String(worldSlot === slot));
    if (homeView) { const img = tag('img'); img.src = homeView.thumbnail(id); img.alt = ''; button.append(img); }
    else button.append(emojiPicture(HOME_ITEMS[id].icon));
    button.addEventListener('click', () => {
      worldSlot = slot; worldChoicesOpen = false; worldMoving = true; worldJustPlaced = null; homeView?.setMoveMode(slot);
      homeView?.react(slot); worldSound(slot); renderWorldChoices();
    });
    return [button];
  }));
  $('world-built').hidden = !home.pieces.some(piece => piece !== null);
  $('world-built').classList.toggle('keyboard-pieces', Boolean(homeView));
  $('btn-world-gift').hidden = ready < 0 || (ready === worldSlot && worldChoicesOpen);
  $('btn-world-play').textContent = home.earned === 0 ? t.playToBuild : t.playAgain;
  renderWorldBuilder(home);
}

function renderWorldBuilder(home) {
  const yards = courtyardCount(home);
  $('world-exploration').hidden = worldChoicesOpen;
  $('btn-world-explore').hidden = yards <= 1;
  $('btn-world-explore').disabled = !homeView;
  $('btn-world-center').disabled = !homeView;
  $('btn-world-blocks').disabled = !homeView;
  $('btn-world-colors').disabled = !homeView;
  $('btn-world-colors').setAttribute('aria-pressed', String(worldPainting));
  $('world-color-palette').hidden = !worldPainting;
  $('world-color-palette').replaceChildren(...Object.entries(CASTLE_COLORS).map(([color, palette]) => {
    const button = tag('button', 'world-color'); button.type = 'button';
    button.setAttribute('aria-label', t.worldColorNames[color]); button.setAttribute('aria-pressed', String(home.color === color));
    button.style.setProperty('--paint', palette?.trim ?? (worldCharacter === 'princess' ? '#b48ada' : '#438bb6'));
    const swatch = tag('span', 'paint-swatch'); swatch.setAttribute('aria-hidden', 'true'); button.append(swatch);
    if (color === 'default') button.append(tag('span', 'paint-original', t.worldOriginal));
    button.addEventListener('click', () => {
      const before = store.characterHome(worldCharacter, worldAge);
      if (before.color === color || !store.changeCastleColor(worldCharacter, color, worldAge)) return;
      rememberWorldLayout(before); homeView?.setHome(store.characterHome(worldCharacter, worldAge));
      sfx.tap(); renderWorldChoices();
    });
    return button;
  }));
  for (const id of ['btn-world-zoom-in', 'btn-world-zoom-out', 'btn-world-see-all']) $(id).disabled = !homeView;
  $('btn-world-blocks').textContent = worldBuilding ? t.worldDone : t.worldBlocks;
  $('btn-world-blocks').setAttribute('aria-pressed', String(worldBuilding));
  $('world-block-tools').hidden = !worldBuilding;
  $('btn-world-undo').disabled = worldUndo.length === 0;
  $('btn-world-undo').hidden = worldUndo.length === 0;
  $('world-block-palette').replaceChildren(...[...BLOCK_KINDS, 'erase'].map(kind => {
    const button = tag('button', 'world-block-kind'); button.type = 'button';
    button.setAttribute('aria-label', t.worldBlockNames[kind]);
    button.setAttribute('aria-pressed', String(kind === worldBlockKind));
    if (kind === 'erase') { const icon = tag('span', 'block-eraser'); icon.setAttribute('aria-hidden', 'true'); button.append(icon); }
    else if (homeView) { const image = tag('img'); image.src = homeView.thumbnail(`block-${kind}`); image.alt = ''; button.append(image); }
    button.addEventListener('click', () => { worldBlockKind = kind; homeView.setBuildMode(kind); renderWorldChoices(); });
    return button;
  }));
  if (worldBuilding || worldPainting) {
    clearTimeout(worldDemoTimer); $('world-demo').hidden = true;
    for (const id of ['world-tools', 'world-choices', 'world-built']) $(id).hidden = true;
    $('world-status').textContent = worldPainting ? t.worldColorHint : worldBlockKind === 'erase' ? t.worldEraseHint : t.worldBuildHint;
  }
  if (homeView) homeView.renderer.domElement.setAttribute('aria-label', `${HOME_THEMES[worldCharacter][getLanguage()]}. ${t.worldExplore}. ${worldPainting ? t.worldColorHint : worldBuilding ? t.worldBuildHint : worldMoving ? t.worldPlace : t.worldTouch}`);
}

function renderRewardGift() {
  const home = store.characterHome(runCharacter, game.age);
  const reward = !runEndless && homeReward(runCharacter, home);
  $('over-gift').hidden = !reward;
  $('btn-over-build').hidden = !reward;
  $('screen-over').classList.toggle('has-island-reward', Boolean(reward));
  if (!reward) return;
  const def = CHARACTERS.find(c => c.id === runCharacter);
  $('over-gift-title').textContent = reward.kind === 'expansion' ? t.newLand : reward.kind === 'gift' ? t.giftFor(nameOf(def)) : t.islandReady;
  $('over-gift-character').src = thumbs[runCharacter] || './art/ui/home.svg';
  $('over-build-label').textContent = reward.kind === 'expansion' ? t.exploreLand : reward.kind === 'gift' ? t.openGift : t.visitIsland;
  $('btn-over-build').querySelector('img').src = reward.kind !== 'visit' ? './art/ui/gift.svg' : './art/ui/home.svg';
  $('over-gift-options').replaceChildren(...reward.items.map(id => {
    const preview = tag('span', 'reward-item');
    try {
      const img = tag('img'); img.src = homeThumbnail(game.renderer, id); img.alt = ''; preview.append(img);
    } catch { preview.append(emojiPicture(HOME_ITEMS[id].icon)); }
    preview.append(tag('span', '', HOME_ITEMS[id][getLanguage()]));
    return preview;
  }));
  const future = futureHomeReward(runCharacter, home);
  $('over-future').hidden = !future;
  $('over-future').replaceChildren();
  if (future) {
    $('over-future').append(tag('span', '', t.moreSurprises));
    for (const id of future.items) {
      try {
        const img = tag('img'); img.src = homeThumbnail(game.renderer, id); img.alt = HOME_ITEMS[id][getLanguage()];
        $('over-future').append(img);
      } catch { $('over-future').append(emojiPicture(HOME_ITEMS[id].icon)); }
    }
  }
}

function startPartyBubbles() {
  const party = game.partyBubbles;
  $('party-pop-hint').textContent = t.partyPop;
  $('party-bubbles').replaceChildren(...Array.from({ length: 6 }, () => {
    const button = tag('button', 'party-bubble');
    button.type = 'button';
    button.disabled = true;
    button.setAttribute('aria-label', t.partyPopBubble);
    button.addEventListener('click', event => {
      event.stopPropagation();
      if (screen !== 'play' || !game.popPartyBubble(Number(button.dataset.bubbleId), party)) return;
      button.disabled = true;
      replay(button, 'popped');
    });
    return button;
  }));
  renderPartyBubbles(0);
}

function renderPartyBubbles(time) {
  const party = game.partyBubbles;
  if (!party) return;
  $('party-pop-hint').style.visibility = time < PARTY_POP_START ? 'hidden' : '';
  const hint = party.popped > 0 || time >= PARTY_POP_END ? t.partyPopped(party.popped) : t.partyPop;
  if ($('party-pop-hint').textContent !== hint) $('party-pop-hint').textContent = hint;
  const field = $('party-bubbles');
  const rise = Math.max(0, field.clientHeight - (field.firstElementChild?.offsetHeight ?? 0));
  [...field.children].forEach((button, slot) => {
    const bubble = party.slots[slot];
    const ready = bubble && time >= bubble.availableAt && time < bubble.expiresAt && time < PARTY_POP_END;
    if (ready && button.dataset.bubbleId !== String(bubble.id)) {
      button.dataset.bubbleId = String(bubble.id);
      button.classList.remove('popped');
    }
    if (ready) {
      const travel = (time - bubble.availableAt) / (bubble.expiresAt - bubble.availableAt);
      button.style.left = `${partyReducedMotion.matches ? [17, 50, 83][slot % 3]
        : [17, 50, 83, 30, 70, 50][slot] + Math.sin(travel * Math.PI * 2 + slot) * 5}%`;
      const position = partyReducedMotion.matches ? (slot < 3 ? 0.6 : 0.1) : (slot < 3 ? 0.78 : 0.49) * (1 - travel);
      button.style.top = `${position * rise}px`;
    }
    button.disabled = !ready;
  });
}

function renderStart() {
  const { totalPoints, best } = store.get();
  write(el.stats, best > 0 ? `⭐ ${t.points(totalPoints)} · ${t.bestRun(best)}` : `⭐ ${t.points(totalPoints)}`);
  // Points only matter while there is a character left to unlock, so the line is hidden otherwise.
  el.stats.hidden = CHARACTERS.every((def) => isUnlocked(def, totalPoints));
  renderCharacters();
  renderGames();
  $('btn-activity').replaceChildren(emojiPicture(GAMES[store.game()].icon), tag('span', '', t.games[store.game()]), tag('span', 'activity-change', t.chooseActivity));
  renderAges();
  renderLevels();
  renderPaces();
  renderPlayModes();
  renderVoiceNote();
}

const currentPace = () => (CONFIG.paces[store.get().pace] ? store.get().pace : CONFIG.pace);

function renderPlayModes() {
  el.playModes.replaceChildren(...['pick', 'run'].map(id => {
    const button = tag('button', 'play-mode');
    button.type = 'button';
    button.classList.toggle('selected', id === store.playMode());
    button.setAttribute('aria-pressed', String(id === store.playMode()));
    button.setAttribute('aria-label', `${t.playModes[id]}: ${t.playModeNotes[id]}`);
    button.append(tag('strong', '', t.playModes[id]), tag('span', '', t.playModeNotes[id]));
    button.addEventListener('click', () => {
      store.update({ playMode: id });
      renderPlayModes();
    });
    return button;
  }));
}

// The belt speed picker.
function renderPaces() {
  const chosen = currentPace();
  el.paces.replaceChildren(
    ...Object.keys(CONFIG.paces).map((id) => {
      const button = tag('button', 'lang-btn', t.paces[id] ?? id);
      button.type = 'button';
      button.dataset.pace = id;
      button.classList.toggle('selected', id === chosen);
      button.setAttribute('aria-pressed', String(id === chosen));
      button.addEventListener('click', () => {
        store.update({ pace: id });
        renderPaces();
      });
      return button;
    }),
  );
}

// Says so, in writing, when this device cannot speak the chosen language.
function renderVoiceNote() {
  const state = voiceState();
  const silent = state === 'none' || state === 'unsupported';
  el.voiceNote.hidden = !silent || store.get().muted;
  el.voiceNote.textContent = t.noVoice;
}

// --- The question banner ---------------------------------------------------------

// Pictures of hands holding up fingers: one hand up to five, then a full hand and the rest.
const handPicture = (fingers) => `./art/hands/${fingers}.png`;

function hands(count) {
  const group = tag('span', 'hands');
  const shown = count > 5 ? [5, count - 5] : [count];
  for (const fingers of shown) {
    const img = tag('img', 'hand');
    img.src = handPicture(fingers);
    img.alt = '';
    img.draggable = false;
    group.append(img);
  }
  return group;
}

// A row of little things to count, five to a line.
function things(count, item = 'apple') {
  if (item === FINGERS) return hands(count);
  const group = tag('span', count > 5 ? 'apples many' : 'apples');
  for (let i = 0; i < count; i++) {
    if (i > 0 && i % 5 === 0) group.append(tag('br'));
    const object = tag('span', 'count-object');
    object.append(emojiPicture(ITEMS[item] ?? ITEMS.apple));
    group.append(object);
  }
  return group;
}

// A shape for the banner, drawn from the same outline the doors use.
// "face" gives it the same little face the doors have (left off the small ones in a row).
function shapePicture(id, face = false) {
  const space = 'http://www.w3.org/2000/svg';
  const make = (name, attributes) => {
    const node = document.createElementNS(space, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
    return node;
  };
  const svg = make('svg', { viewBox: '0 0 100 100', class: 'shape' });
  svg.append(make('path', { d: SHAPES[id] ?? '' }));
  if (face && SHAPES[id]) {
    const spot = faceSpot(SHAPES[id]);
    const { eyes, pupils, smile } = faceParts(spot.x, spot.y, spot.r * 0.8);
    for (const eye of eyes) svg.append(make('circle', { class: 'eye', cx: eye.x, cy: eye.y, r: eye.r }));
    for (const pupil of pupils) svg.append(make('circle', { class: 'pupil', cx: pupil.x, cy: pupil.y, r: pupil.r }));
    const at = (angle) => `${smile.x + smile.r * Math.cos(angle)} ${smile.y + smile.r * Math.sin(angle)}`;
    svg.append(
      make('path', {
        class: 'smile',
        d: `M${at(smile.from)}A${smile.r} ${smile.r} 0 0 1 ${at(smile.to)}`,
        'stroke-width': smile.width,
      }),
    );
  }
  return svg;
}

// A big, bouncy word in rainbow letters with a burst of stars. It comes with spoken
// praise, with a special trick, and when a level is cleared, and it is over in a second.
// It only ever follows a right answer, so it marks the learning without competing with it:
// research on children's apps finds that effects tied to the task help, and extras that
// keep going or have nothing to do with it get in the way (see the README).
const WOW_COLORS = ['#e53935', '#fb8c00', '#fbc02d', '#43a047', '#1e88e5', '#8e24aa'];
let wowTimer = 0;

function wow(text, big = false, reward = false) {
  const word = tag('span', 'wow-word');
  let colored = 0;
  for (const letter of text) {
    const span = tag('span', '', letter);
    if (letter.trim()) span.style.color = WOW_COLORS[colored++ % WOW_COLORS.length];
    word.append(span);
  }
  const count = big || reward ? 14 : 8;
  const stars = Array.from({ length: count }, (_, i) => {
    const star = tag('span', 'wow-star', '⭐');
    star.style.setProperty('--turn', `${(360 / count) * i}deg`);
    return star;
  });
  el.wow.replaceChildren(...stars, ...(reward ? [tag('span', 'reward-star', '⭐')] : []), word);
  el.wow.classList.toggle('big', big);
  el.wow.classList.toggle('reward', reward);
  const duration = reward
    ? runEndless ? (big ? 1.25 : 0.85) : (big ? CONFIG.gapAfterTrick : CONFIG.gapAfterCorrect) - 0.2
    : big ? 1.9 : 1.3;
  el.wow.style.setProperty('--reward-duration', `${duration}s`);
  el.wow.hidden = false;
  replay(el.wow, 'go');
  clearTimeout(wowTimer);
  wowTimer = setTimeout(() => {
    el.wow.hidden = true;
  }, duration * 1000);
}

// Shows a question in the banner. "solved" adds the answer.
function showQuestion(question, solved = false) {
  const answer = () => tag('span', 'answer', String(question.answer));
  const parts = [];

  if (question.kind === 'find') {
    parts.push(tag('span', solved ? 'numeral answer' : 'numeral', String(question.answer)));
  } else if (question.kind === 'same' || question.kind === 'count') {
    parts.push(things(question.answer, question.item));
    if (solved && question.doors !== 'objects') parts.push(' = ', answer());
  } else if (question.kind === 'thing' || question.kind === 'shape') {
    // Listening steps hide the picture until it is answered, unless the voice is off.
    if (solved || question.show || !canSpeak()) {
      parts.push(question.kind === 'thing' ? tag('span', 'picture', THINGS[question.answer]) : shapePicture(question.answer, true));
    } else {
      parts.push(tag('span', 'listen', '🔊'));
    }
  } else if (question.kind === 'after') {
    // "3, 4, 5, ?": the numbers leading up to the missing one.
    const row = tag('span', 'counting');
    for (let n = Math.max(1, question.n - 2); n <= question.n; n++) row.append(tag('span', '', String(n)));
    row.append(tag('span', solved ? 'answer' : 'missing', solved ? String(question.answer) : '?'));
    parts.push(row);
  } else if (question.kind === 'pattern') {
    const piece = (id) => {
      if (question.of === 'shapes') return shapePicture(id);
      const swatch = tag('span', 'swatch');
      swatch.style.background = COLORS[id];
      return swatch;
    };
    const row = tag('span', 'pattern');
    row.append(...question.sequence.map(piece));
    if (solved) {
      const next = piece(question.answer);
      next.classList.add('next');
      row.append(next);
    } else {
      row.append(tag('span', 'missing', '?'));
    }
    parts.push(row);
  } else if (question.kind === 'more' || question.kind === 'fewer') {
    parts.push(tag('span', 'word', question.kind === 'more' ? t.wordMore : t.wordFewer));
  } else if (question.kind === 'color') {
    // Listening steps hide the color until it is answered, unless the voice is off.
    if (solved || question.show || !canSpeak()) {
      const swatch = tag('span', 'swatch');
      swatch.style.background = COLORS[question.answer];
      parts.push(swatch);
    } else {
      parts.push(tag('span', 'listen', '🔊'));
    }
  } else {
    if (question.pictures) {
      const pictures = tag('span', 'sum-pictures');
      pictures.append(things(question.a), tag('span', 'plus', '+'), things(question.b));
      parts.push(pictures);
    }
    const sum = tag('span', 'sum');
    sum.append(`${question.a} + ${question.b} = `, solved ? answer() : '?');
    parts.push(sum);
  }
  el.question.replaceChildren(...parts);
  // Underneath, the same thing in words: the question, then the answer.
  el.ask.textContent = solved ? answerText(question) : askText(question);
}

function stopTeaching() {
  stopSpeaking();
  el.question.classList.remove('count-along');
  for (const object of el.question.querySelectorAll('.count-object')) {
    object.classList.remove('count-active', 'counted');
    object.removeAttribute('data-count');
  }
  $('btn-question-help').classList.remove('help-active');
}

function teachQuestion(question) {
  if (!countableQuestion(question)) return false;
  const objects = [...el.question.querySelectorAll('.count-object')];
  if (objects.length !== question.answer) return false;
  const finish = () => {
    el.question.classList.remove('count-along');
    objects.forEach(object => object.classList.remove('count-active'));
    $('btn-question-help').classList.remove('help-active');
  };
  stopTeaching();
  el.question.classList.add('count-along');
  el.ask.textContent = countingAnswerText(question);
  $('btn-question-help').classList.add('help-active');
  countObjects(objects.length, {
    onCount(number) {
      objects.forEach((object, i) => {
        object.classList.toggle('count-active', i === number - 1);
        object.classList.toggle('counted', i < number);
        if (i < number) object.dataset.count = String(i + 1);
      });
    },
    onCancel: finish,
    onDone() { finish(); speak(countingAnswerText(question)); },
  });
  return true;
}

// Tells the game how much of the top of the screen the question area can take up,
// so the view is framed with the doors below it. Measured with the tallest question there is.
function measureQuestionArea() {
  if (!game) return;
  if (screen === 'tutorial') {
    game.setTopClear((document.querySelector('.tutorial-card').getBoundingClientRect().bottom + 12) / window.innerHeight);
    placeTutorialHand();
    return;
  }
  if (currentQuestion && !el.hud.hidden) {
    const bottom = Math.max(...[el.question, el.ask.parentElement, el.progress].map(node => node.getBoundingClientRect().bottom));
    game.setTopClear(bottom / window.innerHeight);
    return;
  }
  const wasHidden = el.hud.hidden;
  const keep = { nodes: [...el.question.childNodes], ask: el.ask.textContent, className: el.question.className };
  el.hud.style.visibility = 'hidden';
  el.hud.hidden = false;

  // Only things over the middle of the screen can cover the doors.
  const middle = window.innerWidth * 0.4;
  let bottom = 0;
  const tallest = [
    { kind: 'add', a: 4, b: 1, answer: 5, pictures: true },
    { kind: 'count', item: FINGERS, answer: 10 },
  ];
  for (const sample of tallest) {
    showQuestion(sample);
    el.question.className = 'question';
    el.ask.textContent = t.say.isCount(10, t.items.butterfly);
    for (const node of [el.question, el.ask.parentElement, el.progress]) {
      const box = node.getBoundingClientRect();
      if (box.width > 0 && box.right > middle) bottom = Math.max(bottom, box.bottom);
    }
  }

  el.question.replaceChildren(...keep.nodes);
  el.question.className = keep.className;
  el.ask.textContent = keep.ask;
  el.hud.hidden = wasHidden;
  el.hud.style.visibility = '';
  game.setTopClear(bottom / window.innerHeight);
}

// Pick doors counts answered doors; Run & choose shows its remaining chances.
function showProgress(mistakes = game?.mistakes ?? 0) {
  if (runContinuous) {
    const left = Math.max(0, CONFIG.gentleRun.mistakesAllowed - mistakes);
    el.progress.setAttribute('aria-label', t.chancesLeft(left));
    [...el.progress.children].forEach((heart, i) => heart.classList.toggle('used', i >= left));
    return;
  }
  [...el.progress.children].forEach((dot, i) => {
    dot.className = i < runResults.length ? (runResults[i] ? 'hit' : 'miss') : i === runResults.length ? 'now' : '';
  });
}

// --- A run -----------------------------------------------------------------------

function tutorialWords() {
  return game.tutorialStep === 'tap' ? t.tutorialTap : game.tutorialStep === 'swipe' ? t.tutorialSwipe : game.tutorialStep === 'through' ? t.say.go : t.say.praise[0];
}

function placeTutorialHand() {
  if (screen !== 'tutorial') return;
  const gesture = $('tutorial-gesture');
  const step = game.tutorialStep;
  gesture.hidden = step === 'done' || step === 'through';
  gesture.dataset.step = step;
  const fromLane = step === 'tap' ? (game.lane === 0 ? 2 : 0) : game.lane;
  const toLane = fromLane === 2 ? 1 : fromLane + 1;
  const from = game.tutorialPosition(fromLane);
  const to = game.tutorialPosition(toLane);
  gesture.style.left = `${from.x}px`;
  gesture.style.top = `${from.y}px`;
  gesture.style.setProperty('--swipe-distance', `${to.x - from.x}px`);
}

function startTutorial(playAfter = false) {
  tutorialStartsRun = playAfter;
  currentQuestion = null;
  el.wow.hidden = true;
  stopSpeaking();
  setMusicSpeed(1);
  game.setCharacter(currentCharacter());
  show('tutorial');
  $('tutorial-mode').textContent = `${t.playModes[store.playMode()]} · ${t.playModeNotes[store.playMode()]}`;
  preloadSpeech([t.tutorialTap, t.tutorialSwipe]);
  game.startTutorial({ age: store.age(), pace: currentPace(), playMode: store.playMode() });
}

function finishTutorial() {
  stopSpeaking();
  if (tutorialStartsRun) startRun(false, true);
  else goHome();
}

// endless: true for the mode that gets faster and faster and goes on the high score table.
function startRun(endless = false, skipTutorial = false) {
  if (!endless && !skipTutorial && !store.knowsMode()) {
    startTutorial(true);
    return;
  }
  runEndless = endless === true;
  runContinuous = !runEndless && store.playMode() === 'run';
  el.progress.hidden = runEndless;
  el.progress.classList.toggle('chances', runContinuous);
  el.progress.setAttribute('aria-hidden', String(!runContinuous));
  if (runContinuous) el.progress.setAttribute('role', 'img');
  else { el.progress.removeAttribute('role'); el.progress.removeAttribute('aria-label'); }
  runGame = store.game();
  runCharacter = currentCharacter().id;
  runLevel = currentLevel();
  runResults = [];
  el.progress.replaceChildren(...Array.from({ length: runContinuous ? CONFIG.gentleRun.mistakesAllowed : roundRules(store.age()).doors },
    () => runContinuous ? tag('span', 'chance', '❤️') : tag('i')));
  currentQuestion = null;
  game.setCharacter(currentCharacter());
  setMusicSpeed(1);
  el.score.textContent = '0';
  el.question.replaceChildren();
  el.question.className = 'question';
  el.ask.textContent = '';
  showProgress(0);
  el.hint.hidden = false;
  show('play');
  measureQuestionArea();
  game.startRun({
    game: runGame,
    age: store.age(),
    level: runLevel,
    reached: store.cleared(runGame),
    pace: currentPace(),
    playMode: store.playMode(),
    learning: store.learning(runGame),
    endless: runEndless,
  });
  // Nothing is spoken in an endless run: it has sounds only.
  if (runEndless) stopSpeaking();
  // Said inside the tap, which is what lets the voice work on iPhones and iPads.
  else speak(t.say.go);
}

// Adds a run's points and progress to the saved totals. Returns what changed.
function bankRun(score) {
  const before = store.get();
  const totalPoints = before.totalPoints + score;
  const unlocked = CHARACTERS.filter((def) => def.unlockAt > before.totalPoints && def.unlockAt <= totalPoints);
  const newest = unlocked[unlocked.length - 1];
  store.update({
    totalPoints,
    // "Best" is the best endless run. An endless run does not move a child up or down the steps.
    best: runEndless ? Math.max(before.best, score) : before.best,
    // A newly unlocked character is picked straight away. It can be changed on the start screen.
    ...(newest ? { character: newest.id } : {}),
  });
  return { newest, lastName: before.lastName };
}

function goHome() {
  stopSpeaking();
  el.wow.hidden = true;
  setMusicSpeed(1);
  // Leaving a run early still keeps the points and progress earned so far.
  if (screen === 'pause' && game.modeBeforePause !== 'tutorial') bankRun(game.score);
  game.toIdle();
  game.setCharacter(currentCharacter());
  renderStart();
  show('start');
}

function pauseRun() {
  if ((screen === 'play' || screen === 'tutorial') && game.pause()) {
    $('btn-finish-run').hidden = !game.continuousRun || game.modeBeforePause !== 'running' || game.doorsDone < 1;
    stopSpeaking();
    show('pause');
  }
}

const gameEvents = {
  onTutorialStep(step) {
    $('tutorial-instruction').textContent = step === 'done' ? t.tutorialDone : tutorialWords();
    $('btn-tutorial-done').hidden = step !== 'done';
    $('btn-tutorial-skip').hidden = step === 'done';
    $('btn-tutorial-repeat').hidden = step === 'done';
    $('btn-tutorial-done').querySelector('[data-t]').textContent = tutorialStartsRun ? t.play : t.done;
    if (step === 'done') {
      store.finishTutorial(game.playMode);
      sfx.correct();
    }
    measureQuestionArea();
    speak(tutorialWords());
  },

  onQuestion(question) {
    stopTeaching();
    $('btn-question-help').disabled = runEndless;
    currentQuestion = question;
    showQuestion(question);
    el.question.className = 'question';
    replay(el.question, 'new');
    showProgress();
    measureQuestionArea();
    // An endless run has sounds but no talking, and its music speeds up with the belt.
    if (runEndless) {
      setMusicSpeed(Math.sqrt(CONFIG.paces[currentPace()].travel / game.row.travelTime));
      return;
    }
    speak(askText(question));
    if (countableQuestion(question)) preloadCounting();
    // Fetch what might be said next, so it comes without a pause.
    preloadSpeech([spokenAnswer(question), answerText(question), countingAnswerText(question), ...t.say.praise]);
  },

  onAnswer(info) {
    stopTeaching();
    $('btn-question-help').disabled = true;
    if (info.learning && !info.endless) store.saveLearning(runGame, game.age, info.learning, info.playMode);
    el.hint.hidden = true;
    el.score.textContent = String(info.score);
    runResults = info.results;
    showProgress(info.mistakes);

    // Show the answer, so the right one is always seen.
    showQuestion(info.question, true);
    el.question.className = `question ${info.correct ? 'right' : 'wrong'}`;

    if (info.correct) {
      // A special trick gets its own, brighter sound in place of the usual chime.
      if (info.trick) sfx.trick();
      else sfx.correct();
      replay(el.scorePill, 'pop');
      // Give the star burst, praise and character move time to land together.
      const praise = answerPraise(t.say.praise);
      if (!info.endless) speak(praise);
      wow(praise, info.trick, true);
      return info.endless ? 0 : speechSeconds(praise) + 0.25;
    } else {
      sfx.wrong();
      if (!info.endless && !teachQuestion(info.question)) speak(spokenAnswer(info.question));
    }
  },

  // Leave room for a correction before showing the next question.
  isSpeaking,
  questionSeconds: (question) => speechSeconds(askText(question)),
  teachingSeconds: (question) => countableQuestion(question) ? question.answer * 1.8 + 4 : 0,

  onMove() {
    el.hint.hidden = true;
    sfx.move();
    if (screen === 'tutorial') requestAnimationFrame(placeTutorialHand);
  },

  onFinishing({ score, endless }) {
    stopTeaching();
    currentQuestion = null;
    setMusicSpeed(1);
    if (endless) {
      // The right answer stays on show, and the fanfare waits for the bump sound to finish.
      setTimeout(() => sfx.fanfare(), 450);
      return;
    }
    el.question.replaceChildren();
    el.ask.textContent = '';
    $('dance-title').textContent = t.danceParty;
    $('dance-title').classList.remove('finale');
    $('dance-title').hidden = false;
    $('party-controls').hidden = false;
    el.scorePill.hidden = true;
    startPartyBubbles();
    $('btn-party-jump').disabled = true;
    el.hud.classList.add('partying');
    sfx.fanfare();
    el.progress.hidden = true;
    speak(score > 0 ? t.say.finish(score) : t.say.finishZero);
  },

  onPartyFrame(time) {
    renderPartyBubbles(time);
    $('btn-party-jump').disabled = time < 2.8;
  },
  onPartyJump() { sfx.trick(); },
  onPartyPop() { sfx.bubble(); },
  onCharacterTap() { sfx.bop(); },
  onPartyFinale() {
    $('dance-title').textContent = t.partyFinale;
    replay($('dance-title'), 'finale');
    sfx.fanfare();
  },

  onRunEnd(result) {
    finishRun(result);
  },
};

function friendlyTitle(score, total, endless) {
  if (endless) {
    if (score >= 30) return t.overTitle.amazing;
    if (score >= 12) return t.overTitle.great;
    return score >= 1 ? t.overTitle.nice : t.overTitle.zero;
  }
  if (score >= total * 0.9) return t.overTitle.amazing;
  if (score >= total * 0.6) return t.overTitle.great;
  if (score >= 1) return t.overTitle.nice;
  return t.roundFinished;
}

function finishRun({ score, total, endless, continuous = false, bubblesPopped = 0 }) {
  lastScore = score;
  const { newest, lastName } = bankRun(score);

  // Stickers reward completing practice, independently of the learning difficulty.
  const cleared = store.cleared(runGame);
  const passed = !endless;
  const earnedSticker = passed && cleared < LEVELS;
  if (earnedSticker) store.setCleared(runGame, cleared + 1);
  if (passed) store.earnHomeGift(runCharacter, game.age);
  const homeGift = !endless && homeReward(runCharacter, store.characterHome(runCharacter, game.age));
  renderRewardGift();
  el.wow.hidden = true;
  el.overLevel.hidden = !earnedSticker;
  $('btn-over-scores').hidden = !endless; // the high score table is for endless runs
  el.overLevel.classList.toggle('passed', passed);
  write(el.overLevel, earnedSticker ? t.newSticker : '');
  // Keep playing the chosen activity, with no level decision or automatic subject switch.
  $('btn-again').replaceChildren(
    ...(endless
      ? [tag('span', 'next-icon', '♾️')]
      : [tag('span', '', t.playAgain)]),
  );
  // A cleared level earns its sticker.
  el.overSticker.hidden = !earnedSticker;
  write(el.overSticker, earnedSticker ? stickerFor(runGame, cleared) : '');
  if (homeGift) { el.overSticker.hidden = true; el.overLevel.hidden = true; }

  el.overTitle.textContent = friendlyTitle(score, total, endless);
  el.overScore.textContent = String(score);
  el.overScore.parentElement.hidden = !endless && score === 0;
  $('over-bubbles').hidden = endless || bubblesPopped === 0;
  $('over-bubbles').textContent = endless || bubblesPopped === 0 ? '' : t.partyPopped(bubblesPopped);
  el.overStars.hidden = endless || continuous || score === 0;
  el.overStars.style.gridTemplateColumns = `repeat(${Math.min(total, 6)}, auto)`;
  el.overStars.replaceChildren(
    ...Array.from({ length: continuous ? 0 : total }, (_, i) => {
      const star = tag('span', i < score ? 'earned' : '', '⭐');
      star.style.animationDelay = `${0.25 + i * 0.09}s`; // earned stars pop in one after another
      return star;
    }),
  );

  el.overUnlock.hidden = !newest;
  if (newest) {
    el.overUnlockImg.hidden = !thumbs[newest.id];
    if (thumbs[newest.id]) el.overUnlockImg.src = thumbs[newest.id];
    el.overUnlockText.textContent = t.unlocked(nameOf(newest));
  }

  // Only endless runs go on the high score table.
  const madeTheTable = endless && store.qualifies(score);
  el.nameForm.hidden = !madeTheTable;
  el.overButtons.hidden = madeTheTable;
  if (madeTheTable) el.nameInput.value = lastName;

  show('over');
  if (newest || passed) sfx.unlock();
}

// --- Support ------------------------------------------------------------------------

// The places a grown-up can leave a tip, from src/config.js. Only https addresses count.
const supportLinks = () =>
  nativeApp() ? [] : (CONFIG.support ?? []).filter((link) => typeof link?.url === 'string' && link.url.startsWith('https://'));

// The support button is only on the settings screen when there is somewhere for it to go.
function renderSupportButton() {
  $('btn-support').hidden = !hasNativeTips() && supportLinks().length === 0;
}

function renderTips(state) {
  if (screen !== 'support' || supportDestination !== 'support' || !hasNativeTips()) return;
  const inGate = !$('support-gate').hidden;
  $('tip-gate-status').hidden = !inGate || !['gateLoading', 'error'].includes(state.phase);
  $('tip-gate-status').textContent = state.phase === 'gateLoading' ? t.tipLoading : t.tipMessages[state.status] ?? t.tipMessages.failed;
  $('btn-tip-gate-submit').disabled = state.phase !== 'gate';
  $('tip-gate-answer').disabled = state.phase !== 'gate';
  $('tip-products').hidden = inGate || state.products.length === 0;
  $('tip-products').replaceChildren(...state.products.map((product) => {
    const button = tag('button', 'big-btn tip-product');
    button.type = 'button';
    button.append(tag('span', '', t[product.label]), tag('strong', '', product.displayPrice));
    button.disabled = state.phase !== 'ready';
    button.addEventListener('click', () => tips.purchase(product.id));
    return button;
  }));
  const message = state.phase === 'loading' ? t.tipLoading : state.phase === 'purchasing' ? t.tipPurchasing : t.tipMessages[state.status];
  $('tip-status').hidden = inGate || !message;
  $('tip-status').textContent = message ?? '';
  $('btn-tips-retry').hidden = inGate || !['error', 'finished'].includes(state.phase) || ['purchased', 'pending', 'restricted'].includes(state.status);
}

// The support page takes money matters out of a child's reach twice over: it is on the
// settings screen, and it opens with a times-table question a small child cannot answer.
// A wrong answer goes back to the settings screen.
async function openSupport(destination = 'support') {
  tips.close();
  supportDestination = destination;
  stopSpeaking();
  const native = destination === 'support' && hasNativeTips();
  // Tips and erasing ask for the answer to be typed, which a child tapping at random
  // cannot get past. The other pages offer four answers to tap.
  const typed = destination === 'support' || destination === 'erase' || destination === 'settings';
  $('tip-gate-form').hidden = !typed;
  $('gate-answers').hidden = typed;
  $('erase-page').hidden = true;
  $('tip-gate-status').hidden = true;
  $('tip-products').hidden = true;
  $('tip-status').hidden = true;
  $('btn-tips-retry').hidden = true;
  $('support-gate').hidden = false;
  $('support-page').hidden = true;
  $('support-links').replaceChildren();
  show('support');
  if (native) {
    $('gate-ask').textContent = '';
    $('tip-gate-answer').value = '';
    const challenge = await tips.begin();
    if (!challenge || screen !== 'support') return;
    $('gate-ask').textContent = t.gateAsk(challenge.a, challenge.b);
    $('tip-gate-form').onsubmit = async (event) => {
      event.preventDefault();
      const input = $('tip-gate-answer');
      const answer = Number(input.value);
      input.blur();
      const granted = await tips.authorize(answer);
      if (screen !== 'support') return;
      if (!granted) { show('settings'); return; }
      $('support-gate').hidden = true;
      $('support-page').hidden = false;
      renderTips(tips.state);
      await tips.load();
    };
    return;
  }
  const [a, b] = [6 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)];
  const right = a * b;
  if (typed) {
    const input = $('tip-gate-answer');
    input.value = '';
    // The tips page may have left these two switched off.
    input.disabled = false;
    $('btn-tip-gate-submit').disabled = false;
    $('gate-ask').textContent = t.gateAsk(a, b);
    $('tip-gate-form').onsubmit = (event) => {
      event.preventDefault();
      input.blur();
      if (screen !== 'support' || supportDestination !== destination) return;
      if (input.value.trim() !== String(right)) {
        show(destination === 'settings' ? 'start' : 'settings');
        return;
      }
      $('support-gate').hidden = true;
      if (destination === 'settings') { renderSupportButton(); show('settings'); return; }
      if (destination === 'support') {
        renderWebSupportLinks();
        $('support-page').hidden = false;
        return;
      }
      $('erase-page').hidden = false;
      renderErase();
    };
    return;
  }
  const answers = new Set([right]);
  for (const other of [right + a, right - b, right + 10, right - 7, right + 3]) {
    if (answers.size < 4 && other > 0) answers.add(other);
  }
  $('gate-ask').textContent = t.gateAsk(a, b);
  $('gate-answers').replaceChildren(
    ...[...answers]
      .sort(() => Math.random() - 0.5)
      .map((value) => {
        const button = tag('button', 'small-btn', String(value));
        button.type = 'button';
        button.addEventListener('click', () => {
          if (value !== right) {
            show('settings');
            return;
          }
          if (destination === 'privacy') {
            window.location.href = './privacy.html';
            return;
          }
          $('support-gate').hidden = true;
          $('support-page').hidden = false;
        });
        return button;
      }),
  );
  renderWebSupportLinks();
  $('support-gate').hidden = false;
  $('support-page').hidden = true;
  show('support');
}

function renderWebSupportLinks() {
  $('support-links').replaceChildren(
    ...supportLinks().map((link) => {
      const anchor = tag('a', 'big-btn support-link', `${link.icon ? `${link.icon} ` : ''}${link.name ?? ''}`);
      anchor.href = link.url;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      return anchor;
    }),
  );
}

// --- Erasing progress ---------------------------------------------------------------

// What a grown-up can erase: the name on the button, the question asked before it is
// erased, and what erasing does. The levels of the age picked on the start screen come
// first, so one child can start a game over without touching a brother's or sister's levels.
function erasable() {
  const age = store.age();
  const ageName = t.ages[age] ?? String(age);
  return [
    { name: t.eraseLevelsAge(ageName), ask: t.eraseLevelsAgeAsk(ageName), erase: () => store.eraseLevels([age]) },
    { name: t.eraseLevelsAll, ask: t.eraseLevelsAllAsk, erase: () => store.eraseLevels() },
    { name: t.eraseScores, ask: t.eraseScoresAsk, erase: () => store.eraseHighScores() },
    { name: t.eraseAll, ask: t.eraseAllAsk, erase: () => store.eraseEverything() },
  ];
}

// The erase page, shown once the grown-up question is answered. Tapping a thing asks
// "are you sure" first; only the yes button there erases anything.
function renderErase(done = false) {
  $('erase-done').hidden = !done;
  if (done) $('erase-done').textContent = t.eraseDone;
  $('erase-choices').hidden = false;
  $('erase-confirm').hidden = true;
  $('erase-back-row').hidden = false;
  $('btn-erase-yes').onclick = null;
  $('erase-list').replaceChildren(
    ...erasable().map((thing) => {
      const button = tag('button', 'small-btn', thing.name);
      button.type = 'button';
      button.addEventListener('click', () => {
        $('erase-done').hidden = true;
        $('erase-choices').hidden = true;
        $('erase-confirm').hidden = false;
        // Only "no" and "yes" are offered while the question is up.
        $('erase-back-row').hidden = true;
        $('erase-ask').textContent = thing.ask;
        $('btn-erase-yes').onclick = () => {
          if (screen !== 'support' || supportDestination !== 'erase' || $('erase-page').hidden) return;
          thing.erase();
          // A level picked to play again may no longer be open, and the runner may have
          // been a character that is locked again.
          game.setCharacter(currentCharacter());
          renderErase(true);
        };
      });
      return button;
    }),
  );
}

// --- High scores ------------------------------------------------------------------

function showScores(highlight = -1) {
  const list = store.get().highScores;
  el.scoreEmpty.hidden = list.length > 0;
  el.scoreList.hidden = list.length === 0;
  el.scoreList.replaceChildren(
    ...list.map((row, i) => {
      const item = tag('li', i === highlight ? 'mine' : '');
      // Medals for the top three, numbers after that.
      const rank = ['🥇', '🥈', '🥉'][i] ?? String(i + 1);
      item.append(tag('span', 'rank', rank), tag('span', 'name', row.name), tag('span', '', `⭐ ${row.score}`));
      return item;
    }),
  );
  show('scores');
}

// --- Language ------------------------------------------------------------------------

// Fills in every fixed word on the page from src/text.js.
function applyWords() {
  document.documentElement.lang = getLanguage() === 'es' ? 'es-MX' : getLanguage();
  for (const node of document.querySelectorAll('[data-t]')) write(node, t[node.dataset.t]);
  for (const node of document.querySelectorAll('[data-t-label]')) {
    node.setAttribute('aria-label', t[node.dataset.tLabel]);
  }
  for (const button of el.languages.children) {
    const chosen = button.dataset.lang === getLanguage();
    button.classList.toggle('selected', chosen);
    button.setAttribute('aria-pressed', String(chosen));
  }
}

function buildLanguageButtons() {
  el.languages.replaceChildren(
    ...LANGUAGES.map(({ code, label }) => {
      const button = tag('button', 'lang-btn', label);
      button.type = 'button';
      button.dataset.lang = code;
      button.lang = code;
      button.addEventListener('click', () => chooseLanguage(code));
      return button;
    }),
  );
}

// Switches the whole game, words and voice, to a language and remembers it.
function chooseLanguage(code) {
  setLanguage(code);
  setSpeechLanguage(code);
  store.update({ language: code });
  applyWords();
  applyMute();
  renderStart();
  measureQuestionArea();
}

// The first-time screen: one big button for each language, with its flag. The language
// of the phone or tablet goes first. Picking one says "let us go" in that language and
// opens the start screen.
function buildLanguagePick() {
  const device = (navigator.language ?? '').toLowerCase().slice(0, 2);
  const order = [...LANGUAGES].sort((a, b) => Number(b.code === device) - Number(a.code === device));
  $('language-pick').replaceChildren(
    ...order.map(({ code, label, flag }) => {
      const button = tag('button', 'language-btn');
      button.append(tag('span', 'flag', flag));
      button.append(tag('span', '', label));
      button.type = 'button';
      button.lang = code;
      button.addEventListener('click', () => {
        chooseLanguage(code);
        show('start');
        speak(t.say.go);
      });
      return button;
    }),
  );
}

// --- Sound ---------------------------------------------------------------------------

// The sound panel has independent music, voice and effects, plus overall volume.
function applyMute() {
  const settings = store.get();
  const { muted, music, musicVolume, masterVolume, voiceVolume } = settings;
  const silent = muted || masterVolume === 0;
  const playing = music && !silent && musicVolume > 0;
  setSoundVolumes(settings);
  setMuted(muted);
  setSpeechVolume(voiceLevel());
  setSpeechMuted(silent || voiceVolume === 0);
  setMusicVolume(musicVolume);
  setMusic(playing);
  write(el.mute, silent ? '🔇' : '🔊');
  write(el.soundStart, silent ? '🔇' : '🔊');
  for (const button of el.muteButtons) {
    write(button, silent ? t.soundOff : t.soundOn);
    button.classList.toggle('off', silent);
    button.setAttribute('aria-pressed', String(!silent));
  }
  for (const slider of el.volumeSliders) {
    const value = settings[slider.dataset.volume];
    slider.value = String(Math.round(value * 100));
    slider.style.setProperty('--v', String(value));
    slider.setAttribute('aria-valuetext', `${slider.value}%`);
    slider.parentElement.querySelector('output').value = `${slider.value}%`;
  }
}

function toggleMute() {
  const { muted, masterVolume } = store.get();
  const silent = muted || masterVolume === 0;
  store.update({ muted: !silent, masterVolume: masterVolume > 0 ? masterVolume : AUDIO_DEFAULTS.masterVolume });
  applyMute();
  renderVoiceNote();
}

function openSound() {
  pauseRun();
  if (!el.soundDialog.open) el.soundDialog.showModal();
}

function slideVolume(slider) {
  const key = slider.dataset.volume;
  const value = Math.min(1, Math.max(0, Number(slider.value) / 100 || 0));
  const patch = { [key]: value };
  if (value > 0) patch.muted = false;
  if (key === 'musicVolume') patch.music = value > 0;
  store.update(patch);
  applyMute();
  renderVoiceNote();
}

// --- Wiring ----------------------------------------------------------------------------

function wireButtons() {
  window.addEventListener('android-back', (event) => {
    if (el.soundDialog.open) el.soundDialog.close();
    else if (screen === 'world') closeWorld();
    else if (screen === 'play' || screen === 'tutorial') pauseRun();
    else if (screen === 'support') show(supportDestination === 'settings' ? 'start' : 'settings');
    else if (screen === 'activities') show('start');
    else if (['settings', 'scores', 'over', 'pause'].includes(screen)) goHome();
    else return; // At Home, let Android put the app in the background.
    event.preventDefault();
  });
  $('btn-tutorial').addEventListener('click', () => startTutorial(false));
  $('btn-tutorial-skip').addEventListener('click', finishTutorial);
  $('btn-tutorial-done').addEventListener('click', finishTutorial);
  $('btn-tutorial-repeat').addEventListener('click', () => speak(tutorialWords()));
  $('btn-tutorial-sound').addEventListener('click', openSound);
  $('btn-play').addEventListener('click', () => startRun(false));
  $('btn-endless').addEventListener('click', () => startRun(true));
  // "Play again" repeats whichever kind of run was just played.
  $('btn-again').addEventListener('click', () => startRun(runEndless));
  $('btn-party-jump').addEventListener('click', () => game.celebrateTap());
  $('btn-party-next').addEventListener('click', () => game.finishParty());
  $('btn-over-build').addEventListener('click', () => openWorld(runCharacter, game.age));
  $('btn-world-back').addEventListener('click', closeWorld);
  $('btn-world-play').addEventListener('click', () => startRun(false));
  $('btn-world-zoom-in').addEventListener('click', () => homeView?.zoomBy(1.25));
  $('btn-world-zoom-out').addEventListener('click', () => homeView?.zoomBy(1 / 1.25));
  $('btn-world-see-all').addEventListener('click', () => homeView?.seeAll());
  $('btn-world-center').addEventListener('click', () => homeView?.setYard(0));
  $('btn-world-explore').addEventListener('click', () => {
    worldBuilding = false; worldPainting = false; worldMoving = false; worldChoicesOpen = false; worldJustPlaced = null;
    homeView?.setBuildMode(null);
    homeView?.setYard(courtyardCount(store.characterHome(worldCharacter, worldAge)) - 1);
    renderWorldChoices();
  });
  $('btn-world-blocks').addEventListener('click', () => {
    worldBuilding = !worldBuilding; worldPainting = false; worldMoving = false; worldChoicesOpen = false;
    homeView?.setBuildMode(worldBuilding ? worldBlockKind : null); renderWorldChoices();
  });
  $('btn-world-colors').addEventListener('click', () => {
    worldPainting = !worldPainting; worldBuilding = false; worldMoving = false; worldChoicesOpen = false;
    homeView?.setBuildMode(null); renderWorldChoices();
  });
  $('btn-world-undo').addEventListener('click', () => {
    const layout = worldUndo.pop(); if (!layout) return;
    store.restoreHomeLayout(worldCharacter, layout, worldAge);
    worldMoving = false; worldChoicesOpen = false; worldJustPlaced = null; homeView?.setMoveMode(null);
    homeView?.setHome(store.characterHome(worldCharacter, worldAge)); sfx.tap(); renderWorldChoices();
  });
  $('btn-world-change').addEventListener('click', () => {
    worldJustPlaced = null;
    worldChoicesOpen = !worldChoicesOpen; worldMoving = false; homeView?.setMoveMode(null); renderWorldChoices();
  });
  $('btn-world-move').addEventListener('click', () => {
    worldJustPlaced = null;
    worldMoving = !worldMoving; worldChoicesOpen = false;
    homeView?.setMoveMode(worldMoving ? worldSlot : null); renderWorldChoices();
    if (worldMoving) showWorldDemo();
  });
  $('btn-world-gift').addEventListener('click', () => {
    worldBuilding = false; worldPainting = false; homeView?.setBuildMode(null);
    const slot = nextHomeGift(store.characterHome(worldCharacter, worldAge));
    if (slot >= 0) { worldSlot = slot; worldChoicesOpen = true; worldMoving = false; worldJustPlaced = null; homeView?.setMoveMode(null); homeView?.setYard(homeYard(slot)); renderWorldChoices(); }
  });
  $('btn-scores-play').addEventListener('click', () => startRun(true));
  $('btn-scores').addEventListener('click', () => showScores());
  $('btn-settings').addEventListener('click', () => openSupport('settings'));
  $('btn-activity').addEventListener('click', () => { renderGames(); show('activities'); });
  $('btn-activities-back').addEventListener('click', () => show('start'));
  $('world-stage').addEventListener('pointerdown', () => { clearTimeout(worldDemoTimer); $('world-demo').hidden = true; });
  $('btn-support').addEventListener('click', () => openSupport());
  $('btn-tips-retry').addEventListener('click', () => openSupport());
  $('btn-privacy').addEventListener('click', () => openSupport('privacy'));
  $('btn-erase').addEventListener('click', () => openSupport('erase'));
  $('btn-erase-no').addEventListener('click', () => renderErase());
  $('btn-erase-back').addEventListener('click', () => show('settings'));
  $('btn-gate-back').addEventListener('click', () => show(supportDestination === 'settings' ? 'start' : 'settings'));
  $('btn-support-back').addEventListener('click', () => show('settings'));
  $('btn-settings-done').addEventListener('click', () => {
    renderStart();
    show('start');
  });
  $('btn-over-scores').addEventListener('click', () => showScores());
  $('btn-home').addEventListener('click', goHome);
  $('btn-scores-home').addEventListener('click', goHome);
  $('btn-pause-home').addEventListener('click', goHome);
  $('btn-pause').addEventListener('click', pauseRun);
  $('btn-finish-run').addEventListener('click', () => {
    if (game.finishContinuousRun()) show('play');
  });
  $('btn-resume').addEventListener('click', () => {
    game.resume();
    show(game.mode === 'tutorial' ? 'tutorial' : 'play');
    measureQuestionArea();
    if (game.mode === 'tutorial') speak(tutorialWords());
  });
  el.mute.addEventListener('click', openSound);
  el.soundStart.addEventListener('click', openSound);
  for (const button of el.muteButtons) button.addEventListener('click', toggleMute);
  for (const slider of el.volumeSliders) {
    slider.addEventListener('input', () => slideVolume(slider));
    // Let go of the slider afterwards, so the arrow keys go back to moving the runner.
    slider.addEventListener('change', () => slider.blur());
  }

  // Pick doors waits indefinitely; Run & choose renews the time after the repeated voice.
  const helpWithQuestion = () => {
    if ($('btn-question-help').classList.contains('help-active')) return;
    if (screen === 'play' && currentQuestion && game.replayQuestion()) {
      if (!teachQuestion(currentQuestion)) speak(askText(currentQuestion));
    }
  };
  el.question.addEventListener('click', helpWithQuestion);
  $('btn-question-help').addEventListener('click', helpWithQuestion);

  el.nameForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const place = store.addHighScore(el.nameInput.value, lastScore);
    el.nameInput.blur();
    showScores(place);
  });
  // iOS can leave the page scrolled after the keyboard closes.
  el.nameInput.addEventListener('blur', () => window.scrollTo(0, 0));

  // Every button makes a small click sound, except the question, which talks instead.
  document.addEventListener('click', (event) => {
    const button = event.target.closest?.('button');
    if (button && button !== el.question) sfx.tap();
  });
}

function wireTouch() {
  // iOS only plays sound after a touch, so wake the sound, and the music, on every one.
  const wake = () => {
    unlockAudio();
    wakeMusic();
  };
  for (const type of ['pointerdown', 'pointerup', 'touchend', 'click']) {
    document.addEventListener(type, wake, { capture: true, passive: true });
  }

  // Answer gestures are tied to their visible target and originating question.
  const pointerInput = new GamePointerInput(game);
  el.canvas.addEventListener('pointerdown', event => {
    pointerInput.down(event);
    if (event.button === 0) el.canvas.setPointerCapture(event.pointerId);
  });
  el.canvas.addEventListener('pointermove', event => pointerInput.move(event));
  el.canvas.addEventListener('pointerup', event => pointerInput.up(event));
  el.canvas.addEventListener('pointercancel', event => pointerInput.cancel(event));
  el.canvas.addEventListener('lostpointercapture', event => pointerInput.cancel(event));
  // Arrows choose an adjacent lane; 1/2/3 pick any door, and Space picks straight ahead.
  window.addEventListener('keydown', (event) => {
    if (screen !== 'play' && screen !== 'tutorial') return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      if (!event.repeat) game.moveLane(event.key === 'ArrowLeft' ? -1 : 1, 'keyboard');
    } else if (['1', '2', '3', ' ', 'Enter'].includes(event.key) && event.target === document.body) {
      event.preventDefault();
      if (!event.repeat) game.setLane(/^[123]$/.test(event.key) ? Number(event.key) - 1 : game.lane, 'keyboard');
    }
  });

  // Keep the page from zooming, scrolling, or popping up menus under small fingers.
  document.addEventListener('gesturestart', (event) => event.preventDefault());
  document.addEventListener('contextmenu', (event) => event.preventDefault());

  // A phone is played upright. Held sideways, the game pauses and shows a phone turning
  // back up. A tablet (anything at least 540 points on its short side) may be held either
  // way. The screen's own size is used, not the window's, so a keyboard opening does not
  // look like the phone being turned.
  // (A browser that does not report its screen falls back to the size of the window.)
  const shortSide = Math.min(window.screen.width, window.screen.height) || Math.min(window.innerWidth, window.innerHeight);
  const isPhone = shortSide < 540;
  const sideways = window.matchMedia('(orientation: landscape)');
  const checkTurn = () => {
    const type = window.screen.orientation?.type;
    const turned = isPhone && (type ? type.startsWith('landscape') : sideways.matches);
    $('rotate').hidden = !turned;
    if (turned) pauseRun();
  };
  sideways.addEventListener?.('change', checkTurn);
  window.screen.orientation?.addEventListener?.('change', checkTurn);
  checkTurn();
  // Where the device lets a page hold its direction (an installed app on Android), hold it.
  if (isPhone) window.screen.orientation?.lock?.('portrait')?.catch?.(() => {});

  // Pause when the game is put in the background.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseRun();
      // Leaving the app closes the adult area. A StoreKit result can finish safely
      // in native code, but never reopens payment UI over the child's game.
      // The erase page closes too, so a child handed the device does not find it open.
      if (screen === 'settings' || screen === 'support') { renderStart(); show('start'); }
    }
  });

  const refit = () => {
    game.resize();
    measureQuestionArea();
  };
  window.addEventListener('resize', refit);
  window.addEventListener('orientationchange', () => setTimeout(refit, 250));
}

async function init() {
  // The title is the same in every language.
  document.title = CONFIG.title;
  // One piece per word, so each word gets its own color.
  el.title.replaceChildren(...CONFIG.title.split(' ').map((word) => tag('span', '', word)));
  el.title.setAttribute('aria-label', CONFIG.title);
  el.nameInput.maxLength = CONFIG.nameMaxLength;
  el.progress.replaceChildren(...Array.from({ length: roundRules(CONFIG.age).doors }, () => tag('i')));

  // Fetch the hand pictures now, so they are ready when a question needs them.
  for (let fingers = 1; fingers <= 5; fingers++) new Image().src = handPicture(fingers);
  // The same for the little pictures on the doors and in the banner (see emoji.js).
  preloadEmoji([...Object.values(THINGS), ...Object.values(ITEMS), '⭐', '🔊']);

  await Promise.all([store.init(), preloadModels([...CHARACTERS, ...SCENERY, ADVENTURE_TOWER])]);
  // With no language picked yet, the game opens on the screen for picking one.
  const pickedLanguage = store.get().language;
  setLanguage(pickedLanguage || CONFIG.language);
  setSpeechLanguage(getLanguage());
  buildLanguageButtons();
  buildLanguagePick();
  applyWords();
  // The buttons that are a picture and no words (the gear, the house, the music note).
  for (const node of document.querySelectorAll('[data-emoji]')) write(node, node.dataset.emoji);
  thumbs = renderThumbnails(CHARACTERS);

  try {
    game = new Game(el.canvas, gameEvents);
  } catch (error) {
    console.error(error);
    el.stats.textContent = t.cannotShow;
    $('btn-play').hidden = true;
    return;
  }
  game.setCharacter(currentCharacter());

  wireButtons();
  wireTouch();
  applyMute();
  renderStart();
  show(pickedLanguage ? 'start' : 'language');
  measureQuestionArea();
  // The list of voices can arrive late; when it does, check again whether the game can talk.
  onVoicesChanged(renderVoiceNote);
  // The letters can arrive late too, and change how tall the question area is.
  document.fonts?.load('700 40px "Fredoka Variable"').then(measureQuestionArea, () => {});

  // A handle for the automatic test player. Only present while developing.
  if (import.meta.env.DEV) window.__game = game;
}

init();
