// Everything the game remembers between sessions goes through this file.
//
// readRaw() and writeRaw() are the only two functions that touch the device. On the
// website they use the browser's storage; inside the iOS app they use the phone's own.

import { AGE_GROUPS, CONFIG, ageGroupOrDefault, playModeOrDefault } from './config.js';
import { AGES, GAME_IDS, LEVELS, gameOrDefault } from './questions.js';
import { t } from './text.js';
import { AUDIO_DEFAULTS, restoreVolumes } from './audio-settings.js';
import { cleanLearning, restoreLearning } from './learning.js';
import { HOME_IDS, HOME_SLOTS, cleanHomes, restoreHome, chooseHomePiece, moveHomePiece, changeHomeBlock, courtyardCount } from './home-progress.js';
import { CASTLE_COLORS } from './castle-colors.js';

const KEY = 'number-run-save-v1';

// Raised when the rules of a run change so much that old scores no longer compare,
// or simply to wipe the high score table everywhere (each device clears it on its next visit).
// Older saves keep their points and characters but start a fresh high score table.
const RULES = 4;

const DEFAULTS = {
  rules: RULES,
  totalPoints: 0, // points across all games, used for unlocks
  best: 0, // best single run
  highScores: [], // [{ name, score, date }]
  lastName: '', // remembered so it does not have to be typed again
  character: 'apple',
  muted: false,
  music: true, // the quiet tune in the background
  ...AUDIO_DEFAULTS,
  audioSettingsVersion: 1,
  language: '', // empty means: use the starting language from config.js
  pace: '', // belt speed: 'slow', 'normal' or 'fast'; empty means the starting speed from config.js
  game: '', // empty means: use the starting game from config.js
  age: 0, // group: 3 = 3–4, 4 = 4–5, 5 = 5–6; 0 uses the default in config.js
  ageGroupsVersion: 1,
  cleared: {}, // how many levels are cleared in each game, kept apart for each age: { 3: { numbers: 4 } }
  tutorialAges: {}, // completed movement practice, separately for each age sharing this device
  playMode: CONFIG.playMode,
  tutorials: { pick: {}, run: {} }, // each mode teaches its own controls, once per age
  learning: {}, // independent practice history for each age and subject
  runningLearning: {}, // a slower path for combining learning with lane steering
  homes: {}, // earned projects and chosen decorations, by age group and character
};

// Inside the iOS app the save goes into the phone's own settings store, which iOS keeps
// for as long as the app is installed. (It can clear a web page's storage when space is
// short.) On the website nothing changes: the save stays in the browser.
const inApp = () => typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.() === true;
let phoneStore = null;
let phoneWrites = Promise.resolve();
async function nativeStore() {
  // Return the module, not the plugin proxy. An async function would treat the
  // proxy's generated `then` method as a promise and stall native startup.
  phoneStore ??= await import('@capacitor/preferences');
  return phoneStore;
}

async function readRaw() {
  try {
    if (inApp()) {
      await phoneWrites;
      return (await (await nativeStore()).Preferences.get({ key: KEY })).value;
    }
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

async function writeRaw(text) {
  try {
    if (inApp()) {
      // Progress updates reach native storage in order. A failed write
      // must not prevent the next save from being attempted.
      phoneWrites = phoneWrites.then(async () => {
        try { await (await nativeStore()).Preferences.set({ key: KEY, value: text }); } catch {}
      });
      await phoneWrites;
      return;
    }
    window.localStorage.setItem(KEY, text);
  } catch {
    // Saving can fail in private browsing. The game still works, it just forgets.
  }
}

const wholeNumber = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

export function cleanName(name) {
  const tidy = String(name ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, CONFIG.nameMaxLength);
  return tidy || t.defaultName;
}

function cleanScores(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((row) => row && typeof row === 'object')
    .map((row) => ({
      name: cleanName(row.name),
      score: wholeNumber(row.score),
      date: typeof row.date === 'string' ? row.date : '',
    }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, CONFIG.highScoreSlots);
}

function cleanCleared(saved) {
  const cleared = {};
  for (const age of AGES) {
    cleared[age] = {};
    for (const id of GAME_IDS) cleared[age][id] = Math.min(LEVELS, wholeNumber(saved?.[age]?.[id]));
  }
  return cleared;
}

function migrateAgeGroups(saved) {
  if (saved.ageGroupsVersion === 1) return saved;
  const cleared = cleanCleared(saved.cleared);
  const learning = { ...saved.learning, 5: { ...saved.learning?.[5] } };
  for (const id of GAME_IDS) {
    cleared[5][id] = Math.max(cleared[5][id], cleared[6][id]);
    // Keep the most-practised history intact rather than adding mastery credits
    // from two profiles. The original age-six data remains in the save as well.
    const older = saved.learning?.[6]?.[id];
    const current = saved.learning?.[5]?.[id];
    if (wholeNumber(older?.answered) > wholeNumber(current?.answered)) learning[5][id] = older;
  }
  const mergeTutorial = (completed) => ({ ...completed, 5: completed?.[5] === true || completed?.[6] === true });
  return {
    // Zero meant the previous default (age three), even for a child already playing.
    ...saved, ageGroupsVersion: 1, age: saved.age === 6 ? 5 : saved.age === 0 ? 3 : saved.age, cleared, learning,
    tutorialAges: mergeTutorial(saved.tutorialAges),
    tutorials: Object.fromEntries(['pick', 'run'].map(mode => [mode, mergeTutorial(saved.tutorials?.[mode])])),
  };
}

let state = { ...DEFAULTS, cleared: cleanCleared({}) };

export const store = {
  async init() {
    const raw = await readRaw();
    if (!raw) return state;
    try {
      const saved = migrateAgeGroups(JSON.parse(raw));
      const sameRules = saved.rules === RULES;
      state = {
        rules: RULES,
        totalPoints: wholeNumber(saved.totalPoints),
        best: sameRules ? wholeNumber(saved.best) : 0,
        highScores: sameRules ? cleanScores(saved.highScores) : [],
        lastName: typeof saved.lastName === 'string' ? saved.lastName.slice(0, CONFIG.nameMaxLength) : '',
        character: typeof saved.character === 'string' ? saved.character : DEFAULTS.character,
        muted: saved.muted === true,
        music: saved.music !== false,
        ...restoreVolumes(saved),
        audioSettingsVersion: 1,
        pace: typeof saved.pace === 'string' ? saved.pace : '',
        language: typeof saved.language === 'string' ? saved.language : '',
        game: typeof saved.game === 'string' ? saved.game : '',
        age: AGE_GROUPS.includes(saved.age) ? saved.age : 0,
        ageGroupsVersion: 1,
        cleared: cleanCleared(saved.cleared),
        learning: cleanLearning(saved.learning),
        runningLearning: cleanLearning(saved.runningLearning, 'run'),
        homes: cleanHomes(saved.homes),
        tutorialAges: Object.fromEntries(AGES.filter((age) => saved.tutorialAges?.[age] === true).map((age) => [age, true])),
        playMode: playModeOrDefault(saved.playMode),
        tutorials: Object.fromEntries(['pick', 'run'].map(mode => [mode,
          Object.fromEntries(AGES.filter(age => saved.tutorials?.[mode]?.[age] === true).map(age => [age, true])),
        ])),
      };
    } catch {
      state = { ...DEFAULTS, cleared: cleanCleared({}) };
    }
    return state;
  },

  get() {
    return state;
  },

  update(patch) {
    state = { ...state, ...patch };
    writeRaw(JSON.stringify(state));
    return state;
  },

  // The game being played, and the child's progress in it.
  game() {
    return gameOrDefault(state.game, this.age());
  },

  // Each selected age group keeps its own learning history and stickers.
  age() {
    return ageGroupOrDefault(state.age);
  },

  playMode() { return playModeOrDefault(state.playMode); },

  characterHome(character = state.character, age = this.age()) {
    return restoreHome(state.homes?.[ageGroupOrDefault(age)]?.[character]);
  },

  earnHomeGift(character, age = this.age()) {
    if (!HOME_IDS.includes(character)) return false;
    age = ageGroupOrDefault(age);
    const home = this.characterHome(character, age);
    const gift = home.earned < HOME_SLOTS;
    home.rounds++;
    if (gift) home.earned++;
    this.update({ homes: { ...state.homes, [age]: { ...state.homes?.[age], [character]: home } } });
    return gift;
  },

  changeHomeBlock(character, yard, point, kind, age = this.age()) {
    if (!HOME_IDS.includes(character)) return false;
    age = ageGroupOrDefault(age);
    const home = changeHomeBlock(this.characterHome(character, age), yard, point, kind);
    if (!home) return false;
    this.update({ homes: { ...state.homes, [age]: { ...state.homes?.[age], [character]: home } } });
    return true;
  },

  revealHomeExpansion(character, age = this.age()) {
    if (!HOME_IDS.includes(character)) return false;
    age = ageGroupOrDefault(age);
    const home = this.characterHome(character, age);
    if (home.expansionsSeen >= courtyardCount(home) - 1) return false;
    home.expansionsSeen++;
    this.update({ homes: { ...state.homes, [age]: { ...state.homes?.[age], [character]: home } } });
    return true;
  },

  changeCastleColor(character, color, age = this.age()) {
    if (!HOME_IDS.includes(character) || !Object.hasOwn(CASTLE_COLORS, color)) return false;
    age = ageGroupOrDefault(age);
    const home = { ...this.characterHome(character, age), color };
    this.update({ homes: { ...state.homes, [age]: { ...state.homes?.[age], [character]: home } } });
    return true;
  },

  restoreHomeLayout(character, layout, age = this.age()) {
    if (!HOME_IDS.includes(character)) return false;
    age = ageGroupOrDefault(age);
    const current = this.characterHome(character, age);
    const home = restoreHome({ ...current, color: layout.color ?? current.color, blocks: layout.blocks, pieces: layout.pieces, positions: layout.positions });
    this.update({ homes: { ...state.homes, [age]: { ...state.homes?.[age], [character]: home } } });
    return true;
  },

  placeHomePiece(character, slot, choice, age = this.age()) {
    if (!HOME_IDS.includes(character)) return false;
    age = ageGroupOrDefault(age);
    const home = chooseHomePiece(this.characterHome(character, age), slot, choice);
    if (!home) return false;
    this.update({ homes: { ...state.homes, [age]: { ...state.homes?.[age], [character]: home } } });
    return true;
  },

  moveHomePiece(character, slot, point, age = this.age()) {
    if (!HOME_IDS.includes(character)) return false;
    age = ageGroupOrDefault(age);
    const home = moveHomePiece(this.characterHome(character, age), slot, point);
    if (!home) return false;
    this.update({ homes: { ...state.homes, [age]: { ...state.homes?.[age], [character]: home } } });
    return true;
  },

  learning(gameId = this.game(), mode = this.playMode()) {
    const saved = mode === 'run' ? state.runningLearning : state.learning;
    return restoreLearning(this.age(), gameId, saved?.[this.age()]?.[gameId], mode);
  },

  saveLearning(gameId, age, learning, mode = this.playMode()) {
    age = ageGroupOrDefault(age);
    const key = mode === 'run' ? 'runningLearning' : 'learning';
    this.update({ [key]: { ...state[key], [age]: { ...state[key]?.[age], [gameId]: restoreLearning(age, gameId, learning, mode) } } });
  },

  knowsMode(mode = this.playMode()) { return state.tutorials?.[mode]?.[this.age()] === true; },

  finishTutorial(mode = this.playMode()) {
    this.update({ tutorials: { ...state.tutorials, [mode]: { ...state.tutorials?.[mode], [this.age()]: true } } });
  },

  // How many levels of a game are cleared, for the age that is picked.
  cleared(gameId = this.game()) {
    return state.cleared[this.age()]?.[gameId] ?? 0;
  },

  setCleared(gameId, count) {
    const age = this.age();
    const levels = Math.min(LEVELS, wholeNumber(count));
    this.update({ cleared: { ...state.cleared, [age]: { ...state.cleared[age], [gameId]: levels } } });
  },

  // True when a score earns a place in the high score table.
  qualifies(score) {
    if (score < 1) return false;
    const list = state.highScores;
    return list.length < CONFIG.highScoreSlots || score > list[list.length - 1].score;
  },

  // Adds a score and returns its position in the table (0 = top).
  addHighScore(name, score) {
    const entry = { name: cleanName(name), score: wholeNumber(score), date: new Date().toISOString() };
    const list = [...state.highScores];
    // Goes below older scores of the same value.
    let index = list.findIndex((row) => row.score < entry.score);
    if (index === -1) index = list.length;
    list.splice(index, 0, entry);
    this.update({ highScores: list.slice(0, CONFIG.highScoreSlots), lastName: entry.name });
    return index;
  },

  // --- Erasing. Only the grown-ups' page in the settings calls these. --------------------

  // Forgets the cleared levels, and so the stickers, of every game for the ages given.
  // Points and unlocked characters are kept.
  eraseLevels(ages = AGES) {
    // Erasing the 5–6 group also removes the retained age-six history.
    if (ages.includes(5)) ages = [...new Set([...ages, 6])];
    const empty = cleanCleared({});
    const cleared = { ...state.cleared };
    for (const age of ages) if (AGES.includes(age)) cleared[age] = empty[age];
    const learning = { ...state.learning };
    for (const age of ages) if (AGES.includes(age)) delete learning[age];
    const runningLearning = { ...state.runningLearning };
    for (const age of ages) if (AGES.includes(age)) delete runningLearning[age];
    const homes = { ...state.homes };
    for (const age of ages) if (AGES.includes(age)) delete homes[age];
    this.update({ cleared, learning, runningLearning, homes });
  },

  // Empties the high score table. The best endless run goes with it: it is the top of that table.
  eraseHighScores() {
    this.update({ highScores: [], best: 0 });
  },

  // Starts over as if the game had never been played: levels, high scores, points, the
  // characters those points unlocked, and the first-level practice. The settings stay
  // (language, sound, speed, and the age and game that are picked).
  eraseEverything() {
    this.update({
      totalPoints: 0,
      best: 0,
      highScores: [],
      lastName: '',
      character: DEFAULTS.character,
      cleared: cleanCleared({}),
      tutorialAges: {},
      tutorials: { pick: {}, run: {} },
      learning: {},
      runningLearning: {},
      homes: {},
    });
  },
};
