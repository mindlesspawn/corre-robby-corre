// Every number and color you might want to tune lives here.

export const CONFIG = {
  // Written all in lower case on purpose.
  title: 'corre, robby, corre',

  // The language the game uses until one is picked: 'en' (English) or 'es' (Spanish).
  // The very first time, the game opens on a screen for picking it, and it can be changed
  // later on the settings screen. The words themselves are in src/text.js. The title is
  // "corre, robby, corre" in every language.
  language: 'en',

  // The game picked the first time someone plays. The games are listed in src/questions.js.
  game: 'numbers',
  age: 4, // starting group: 3 = ages 3–4, 4 = ages 4–5, 5 = ages 5–6
  playMode: 'pick', // 'pick' waits for a choice; 'run' brings the gates toward the runner

  // --- Treadmill -----------------------------------------------------------
  laneWidth: 2, // distance between lane centres
  spawnDistance: 32, // starting distance in Endless, also the reference distance for running speed
  runSpawnDistance: 18, // closer, more readable gates in the regular running mode
  choiceDistance: 5.5, // large, nearby gates in the default picking mode

  // --- Speed ---------------------------------------------------------------
  // Settings controls running speed. Pick doors waits for a deliberate choice;
  // Run & choose also uses this pace to set its answer window.
  paces: {
    slow: { travel: 6.5 },
    normal: { travel: 5.0 },
    fast: { travel: 4.0 },
  },
  pace: 'normal', // the speed picked the first time someone plays
  maxWaitForVoice: 6, // the next doors wait up to this long for the voice to finish talking
  // Only Run & choose has an answer window. Counting and younger ages get more time.
  ageEase: {
    3: { slower: 1.3, perItem: 0.7 }, 4: { slower: 1.15, perItem: 0.5 },
    5: { slower: 1.05, perItem: 0.3 }, 6: { slower: 1, perItem: 0.15 },
  },

  // Pick doors keeps a steady pace. Run & choose uses the gentler curve below;
  // its spoken-question and thinking-time minimums still apply.
  minTravelTime: 2.5, // never faster than this, so there is always time to look
  travelTimeStep: 0, // how much quicker each speed step is; 0 means no speeding up
  correctPerSpeedStep: 3, // right answers needed for one speed step
  speedStepsLostOnMiss: 2, // a wrong answer slows things down again
  gentleRun: {
    mistakesAllowed: 3,
    startTravelScale: 1.15,
    speedPerCorrect: 0.001, // one tenth of one percent per successful answer
    maxSpeedIncrease: 0.15, // at most 15% above this session's gentle starting speed
    easeAfterMiss: 5,
  },

  // --- A run ---------------------------------------------------------------
  // Pick doors has short rounds. Run & choose ends after three mistakes or when stopped.
  // A wrong door bumps the runner back; the next right door brings it forward again.
  rounds: {
    3: { doors: 6, clearAt: 4 },
    4: { doors: 6, clearAt: 4 },
    5: { doors: 6, clearAt: 4 },
    6: { doors: 6, clearAt: 4 },
  },
  trickEvery: 3, // every third right answer; the final door leads into the party instead
  celebrateTime: 10, // signature entrance, a bubble-popping bonus and shared finale
  endlessCelebrateTime: 2.4,

  // --- Advanced Challenge (called `endless` internally) -----------------------
  // Questions come at random and every right answer makes the belt faster.
  // It goes on until the first miss, which ends the run. Sounds play, but nothing is spoken.
  endless: {
    faster: 0.93, // each right answer multiplies the travel time by this
    minTravel: 0.85, // the absurd top speed: under a second from doors appearing to arriving
    minSteps: 3, // questions come from at least this many of a game's first steps
  },

  // --- Support ---------------------------------------------------------------
  // The game is free and has no ads. This is where a grown-up can leave a tip if they
  // want to. List one or more places here and a "support" button appears at the bottom
  // of the settings screen; with nothing listed there is no button at all.
  // Web only, behind the grown-up check. Native apps use their own purchase flow.
  // Only addresses that start with https:// are used.
  support: [{ name: 'Stripe', url: 'https://buy.stripe.com/4gM4gBbtJdS46eo0oJaVa00' }],

  // --- High scores ---------------------------------------------------------
  highScoreSlots: 10,
  nameMaxLength: 10,

  // --- Pauses between questions (seconds) ----------------------------------
  gapAfterCorrect: 1.9, // total celebration time, overlapping the doors leaving
  gapAfterTrick: 2.4, // a longer beat for the special third-answer move
  correctionHold: 2.4, // keep the marked doors visible; a longer spoken correction can extend this
  gapAfterWrong: 0.65, // a brief settling beat after the explanation and doors clear
};

// Round lengths and thresholds are playtesting choices, not developmental norms.
export const AGE_GROUPS = [3, 4, 5];
export const ageGroupOrDefault = (age) => age === 6 ? 5 : AGE_GROUPS.includes(age) ? age : CONFIG.age;
export const roundRules = (age) => CONFIG.rounds[age] ?? CONFIG.rounds[CONFIG.age];
export const playModeOrDefault = (mode) => mode === 'run' ? 'run' : CONFIG.playMode;

// The door colors, which are also the colors taught in the colors game.
// Their names in each language are in src/text.js.
export const COLORS = {
  red: '#e53935',
  blue: '#1e88e5',
  yellow: '#ffd21f',
  green: '#3fa34d',
  orange: '#f57c00',
  purple: '#8e24aa',
  pink: '#f48fb1',
  brown: '#8d5a3b',
  black: '#263238',
  white: '#ffffff',
};

// The bright colors doors are painted when their color is only decoration.
export const DOOR_COLORS = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink'].map((id) => COLORS[id]);

// The look of the world. Plain colors for now; art can replace these later.
export const THEME = {
  sky: '#9ad8ff',
  floor: '#8fd67f',
  treadmillBody: '#37474f',
  belt: '#455a64',
  laneLine: '#fff9e5',
  rail: '#ff7043',
  // Toy blocks standing beside the treadmill.
  blocks: ['#ef5350', '#42a5f5', '#ffca28', '#66bb6a', '#ab47bc', '#ff8a65'],
  // Door signs
  signPlain: { back: '#ffffff', text: '#1a237e' },
  signRight: { back: '#43a047', text: '#ffffff' },
  signWrong: { back: '#ffcc80', text: '#5d4037' },
  // Confetti
  confetti: ['#fff176', '#ffffff', '#ff8a80', '#80d8ff', '#b9f6ca', '#ea80fc', '#ffd180'],
};
