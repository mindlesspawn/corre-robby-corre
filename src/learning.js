// Age chooses a starting point and a pace, never a permanent ceiling.
// These practice thresholds are product tuning, not a developmental assessment.
import { GAMES, ageOrDefault, gameOrDefault, makeQuestion } from './questions.js';

export const PRACTICE = { 3: 24, 4: 12, 5: 9, 6: 6 };
export const RUN_PRACTICE = { 3: 72, 4: 48, 5: 36, 6: 24 };
const practiceFor = (age, mode) => (mode === 'run' ? RUN_PRACTICE : PRACTICE)[age];
const steps = (age, ...levels) => levels.map(level => ({ age, level }));
const PATHS = {
  numbers: [
    ...steps(3, 0, 2, 3, 4, 6, 7, 8), ...steps(4, 1, 2, 3, 4, 5, 6, 7, 8, 9),
    ...steps(5, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9), ...steps(6, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9),
  ],
  colors: [...steps(3, 0, 1, 2, 3, 4, 5, 7, 9), ...steps(4, 4, 6), ...steps(5, 2, 3, 4, 5, 6, 7, 8), ...steps(6, 7, 8, 9)],
  shapes: [...steps(3, 0, 1, 2, 3, 5, 6, 7, 8, 9), ...steps(4, 3, 4, 5, 6, 7, 8, 9), ...steps(5, 5, 6, 7, 8, 9)],
  patterns: [...steps(4, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9), ...steps(5, 6, 7, 8, 9), ...steps(6, 4, 5, 6, 7, 8, 9)],
};
const vocabulary = [...steps(3, 0, 1, 2, 3, 4, 6, 7, 9), ...steps(4, 3, 5, 6, 7, 8, 9), ...steps(5, 6, 7, 8, 9)];
for (const id of ['fruit', 'animals', 'princess']) PATHS[id] = vocabulary;
const STARTS = {
  numbers: [0, 2, 12, 22], colors: [0, 3, 7, 9], shapes: [0, 3, 9, 12],
  patterns: [0, 0, 2, 4], fruit: [0, 3, 6, 8], animals: [0, 3, 6, 8], princess: [0, 3, 6, 8],
};
export const learningPath = (game) => PATHS[game] ?? PATHS.numbers;
const integer = (n, max) => Math.min(max, Math.max(0, Number.isFinite(n) ? Math.floor(n) : 0));

export function restoreLearning(age, game, saved, mode = 'pick') {
  age = ageOrDefault(age);
  game = gameOrDefault(game, age);
  const path = learningPath(game);
  return {
    step: saved && Number.isFinite(saved.step) ? integer(saved.step, path.length - 1) : STARTS[game][age - 3],
    credit: integer(saved?.credit, practiceFor(age, mode)),
    probes: integer(saved?.probes, 2),
    answered: integer(saved?.answered, 1000000),
    recent: Array.isArray(saved?.recent) ? saved.recent.filter(x => typeof x === 'boolean').slice(-6) : [],
    support: integer(saved?.support, 2),
  };
}

export function learningQuestion(age, game, saved, previous = '', mode = 'pick') {
  age = ageOrDefault(age);
  const state = restoreLearning(age, game, saved, mode);
  const trialEvery = mode === 'run' ? 6 : age >= 5 ? 2 : 3;
  let step = state.step;
  if (state.support) step = Math.max(0, step - 1);
  // Introduce the next idea one question at a time, among familiar practice.
  else if (state.credit >= Math.ceil(practiceFor(age, mode) * (mode === 'run' ? 0.75 : 0.6))
    && state.answered % trialEvery === trialEvery - 1) {
    step = Math.min(learningPath(game).length - 1, step + 1);
  }
  const spec = learningPath(game)[step];
  return { ...makeQuestion(game, spec.age, spec.level, previous), learningStep: step };
}

export function learnFromAnswer(age, game, saved, correct, questionStep, mode = 'pick') {
  age = ageOrDefault(age);
  const state = restoreLearning(age, game, saved, mode);
  state.answered += 1;
  state.recent = [...state.recent, correct === true].slice(-6);
  if (correct) {
    if (questionStep >= state.step) state.credit = Math.min(practiceFor(age, mode), state.credit + 1);
    if (questionStep > state.step) state.probes = Math.min(2, state.probes + 1);
    state.support = Math.max(0, state.support - 1);
    if (state.credit >= practiceFor(age, mode) && state.probes >= 2 && state.recent.filter(Boolean).length >= 5
      && state.step < learningPath(game).length - 1) {
      state.step += 1;
      state.credit = 0;
      state.probes = 0;
      state.support = 1;
      state.recent = [];
    }
  } else {
    state.credit = Math.max(0, state.credit - 2);
    state.probes = 0;
    state.support = 1;
    // A missed stretch question returns to the familiar task; two misses at the
    // familiar task move back one step. No points or stickers are taken away.
    if (questionStep <= state.step && state.recent.slice(-2).length === 2 && state.recent.slice(-2).every(x => !x)) {
      state.step = Math.max(0, state.step - 1);
      state.credit = 0;
      state.recent = [];
      state.support = 0;
    }
  }
  return state;
}

export function cleanLearning(saved, mode = 'pick') {
  return Object.fromEntries([3, 4, 5, 6].map(age => [age, Object.fromEntries(
    Object.keys(GAMES).filter(id => GAMES[id].plans[age]).map(id => [id, restoreLearning(age, id, saved?.[age]?.[id], mode)]),
  )]));
}
