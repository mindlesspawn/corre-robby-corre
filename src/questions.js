// THE GAMES AND THEIR LEVELS
//
// GAMES lists each game the player can pick on the start screen. For every age (3, 4, 5,
// and 6 for six and older) a game has ten levels, easiest first. A level is one run of
// doors. Getting enough of them right (rounds in config.js) clears the level and opens
// the next one, and each level adds a little: one more color, a bigger number, a harder
// pattern. What each age is given follows early-childhood sources, listed in the README.
//
// Kinds of question:
//   same     match the banner's amount to objects, then dots or a number with dots
//   count    the banner shows a few things; find the door with the number that says how many
//   find     the banner shows a number; find the door with that many dots
//   more     find the door with the most dots ("fewer": the door with the least).
//            A "compare" level asks one or the other at random.
//   after    the banner counts 3, 4, 5 ... ; find the door with the number that comes next
//   add      the banner shows a sum; find the door with the answer
//   color    the banner shows or says a color; find the door of that color
//   thing    the banner shows or names a thing (a crown, a dog, a banana...); find its picture
//   shape    the banner shows or names a shape; find the door with that shape
//   pattern  the banner shows a repeating row (red, blue, red, blue...); find what comes next
//   mix      one of several kinds above, picked afresh for each question (a review level)
//
// Each game also has ten stickers, one for each level cleared. They show on the start
// screen in place of the level's number.
//
// To change a level, edit its line in the game's plan for that age.
// To add a game, add an entry to GAMES and its name to src/text.js.
// To add a new kind of question, add a maker below, then teach src/main.js how to show it
// and src/text.js how to say it.

import { CONFIG } from './config.js';

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

export function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rand(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// The age groups on the start screen. 6 means six and older.
export const AGES = [3, 4, 5, 6];

// How many levels each game has for each age.
export const LEVELS = 10;

// --- What the games are made of ---------------------------------------------------------

// The colors, in the order they are brought in. Their looks are in src/config.js and
// their names in src/text.js.
const COLOR_IDS = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink', 'brown', 'black', 'white'];
// Colors that are easy to mix up, for the hardest listening levels.
const WARM = ['red', 'orange', 'pink'];
const COOL = ['blue', 'purple', 'green'];
const DARK = ['brown', 'black', 'purple'];
const LIGHT = ['white', 'yellow', 'pink'];

// The little pictures used by the "find it" games: princess things, animals and fruit.
// Their names in each language are in src/text.js. Each game uses its own list below,
// in the order the pictures are brought in, most familiar first.
export const THINGS = {
  // princess things
  crown: '👑',
  castle: '🏰',
  unicorn: '🦄',
  dress: '👗',
  ring: '💍',
  wand: '🪄',
  shoe: '👠',
  rose: '🌹',
  frog: '🐸',
  gem: '💎',
  fairy: '🧚',
  dragon: '🐉',
  key: '🔑',
  // animals
  dog: '🐶',
  cat: '🐱',
  cow: '🐮',
  duck: '🦆',
  pig: '🐷',
  horse: '🐴',
  chicken: '🐔',
  rabbit: '🐰',
  fish: '🐟',
  bird: '🐦',
  sheep: '🐑',
  lion: '🦁',
  elephant: '🐘',
  monkey: '🐵',
  // fruit
  apple: '🍎',
  banana: '🍌',
  strawberry: '🍓',
  orange: '🍊',
  watermelon: '🍉',
  pineapple: '🍍',
  pear: '🍐',
  lemon: '🍋',
  peach: '🍑',
  mango: '🥭',
  coconut: '🥥',
  avocado: '🥑',
  kiwi: '🥝',
};
const PRINCESS = ['crown', 'castle', 'unicorn', 'dress', 'ring', 'wand', 'shoe', 'rose', 'frog', 'gem', 'fairy', 'dragon', 'key'];
const ANIMALS = ['dog', 'cat', 'cow', 'duck', 'pig', 'horse', 'chicken', 'rabbit', 'fish', 'bird', 'sheep', 'frog', 'lion', 'elephant', 'monkey'];
const FRUIT = ['apple', 'banana', 'strawberry', 'orange', 'watermelon', 'pineapple', 'pear', 'lemon', 'peach', 'mango', 'coconut', 'avocado', 'kiwi'];

// Shapes, as outlines inside a 100 x 100 box. Their names are in src/text.js.
const starPoints = Array.from({ length: 10 }, (_, i) => {
  const radius = i % 2 ? 19 : 46;
  const angle = ((-90 + i * 36) * Math.PI) / 180;
  return `${(50 + radius * Math.cos(angle)).toFixed(1)} ${(53 + radius * Math.sin(angle)).toFixed(1)}`;
});
export const SHAPES = {
  circle: 'M50 6a44 44 0 1 0 0.01 0z',
  square: 'M10 10h80v80h-80z',
  triangle: 'M50 8L95 90H5z',
  star: `M${starPoints.join('L')}z`,
  heart: 'M50 90C20 68 6 50 6 32a22.3 22.3 0 0 1 44-6a22.3 22.3 0 0 1 44 6c0 18-14 36-44 58z',
  rectangle: 'M5 27h90v46h-90z',
  oval: 'M4 50a46 29 0 1 0 92 0a46 29 0 1 0 -92 0z',
  diamond: 'M50 5L86 50L50 95L14 50z',
  hexagon: 'M95 50L72.5 89L27.5 89L5 50L27.5 11L72.5 11z',
};
const SHAPE_IDS = Object.keys(SHAPES);
// Shapes that are easy to mix up.
const ROUND = ['circle', 'oval', 'hexagon'];
const BOXY = ['square', 'rectangle', 'diamond'];

// Other ways to draw a shape that are still that shape. Toys and apps mostly show one
// "usual" triangle and rectangle, and children who only see those can come to think the
// others do not count (the research is in the README). So the later levels draw shapes
// in different sizes and tilts, and then in different proportions too.
const OTHER_FORMS = {
  triangle: ['M50 5L71 95H29z', 'M50 30L97 76H3z', 'M14 10V90H86z', 'M24 14L94 86H6z'], // tall, flat, right-angled, lopsided
  rectangle: ['M3 32h94v36h-94z', 'M30 4h40v92h-40z'], // long and thin, tall
  oval: ['M21 50a29 46 0 1 0 58 0a29 46 0 1 0 -58 0z', 'M3 50a47 21 0 1 0 94 0a47 21 0 1 0 -94 0z'], // tall, long and thin
  diamond: ['M50 20L95 50L50 80L5 50z'], // wide
};
// How far each shape may be turned, in degrees. A square is never turned onto its corner,
// where it would look like the diamond; a circle looks the same however it is turned.
const TURNS = {
  triangle: [0, 30, 60, 90, 135, 180, 225, 270, 315],
  rectangle: [0, 90, 20, -20],
  square: [0, 12, -12, 20, -20],
  oval: [0, 90, 30, -30],
  hexagon: [0, 30, 15],
  star: [0, 18, -18, 36],
  heart: [0, 10, -10],
};
const SIZES = [0.7, 0.85, 1];

// How one shape is drawn on a door. strength 1 changes size and tilt; 2 also changes proportions.
function formFor(id, strength) {
  const others = strength >= 2 ? OTHER_FORMS[id] : undefined;
  const path = others && Math.random() < 0.6 ? others[rand(0, others.length - 1)] : undefined;
  const turns = TURNS[id] ?? [0];
  const turn = turns[rand(0, turns.length - 1)];
  // A shape turned part of the way needs a little more room, so it is never drawn full size.
  // An unusual drawing is kept big enough to see what it is.
  const size = SIZES[rand(path ? 1 : 0, turn % 90 === 0 ? SIZES.length - 1 : 1)];
  return { path, turn, size };
}

// --- Short ways to write a level --------------------------------------------------------

const same = (max, how = {}) => ({ kind: 'same', max, ...how });
const matchingItems = ['strawberry', 'apple', 'ball'];
const familiarItems = [...matchingItems, 'flower'];
const fruitItems = [...familiarItems, 'banana', 'pear'];
const treasureItems = [...fruitItems, 'crown', 'gem'];
const libraryItems = [...treasureItems, 'mango', 'avocado', 'key', 'wand', 'castle', 'bus', 'cup', 'backpack', 'spoon', 'tree'];
const objects = (max, how = {}) => same(max, { doors: 'objects', items: matchingItems, ...how });
const find = (max) => ({ kind: 'find', max });
const more = (max, gap) => ({ kind: 'more', max, gap });
const fewer = (max, gap) => ({ kind: 'fewer', max, gap });
const compare = (max, gap) => ({ kind: 'compare', max, gap }); // gap: how far ahead the right door is
const count = (max, doors, items) => ({ kind: 'count', max, doors, items }); // 'both': numbers with dots
const after = (max) => ({ kind: 'after', max });
const add = (maxSum, how = {}) => ({ kind: 'add', maxSum, ...how });
const withPictures = { pictures: true };

// "see" shows the color, thing or shape and says its name: the child matches what they see.
// "hear" only says the name: the child has to know it. The number is how many are in play.
const colors = (n) => COLOR_IDS.slice(0, n);
const seeColors = (n) => ({ kind: 'color', colors: colors(n), show: true });
const hearColors = (n) => ({ kind: 'color', colors: Array.isArray(n) ? n : colors(n), show: false });
// The ten levels of a "find it" game for each age, for any list of pictures: match by
// sight first, then find from the name alone, a few more pictures at a time. The same
// plan serves the princess, animal and fruit games.
function findItPlans(list) {
  const see = (n) => ({ kind: 'thing', pool: list.slice(0, n), show: true });
  const hear = (n) => ({ kind: 'thing', pool: list.slice(0, n), show: false });
  const all = list.length;
  return {
    3: [see(3), see(4), see(5), hear(3), see(6), mix(see(6), hear(3)), see(9), hear(4), mix(see(9), hear(4)), hear(5)],
    4: [see(9), hear(4), hear(5), hear(6), mix(see(9), hear(6)), hear(7), hear(8), see(all), hear(9), mix(see(all), hear(9))],
    5: [see(all), hear(6), hear(7), hear(8), hear(9), hear(10), hear(11), hear(12), hear(all), mix(see(all), hear(all))],
    6: [see(all), hear(7), hear(8), hear(9), hear(10), hear(11), hear(12), hear(all), hear(all), hear(all)],
  };
}
const seeShapes = (n) => ({ kind: 'shape', pool: SHAPE_IDS.slice(0, n), show: true });
const hearShapes = (n) => ({ kind: 'shape', pool: Array.isArray(n) ? n : SHAPE_IDS.slice(0, n), show: false });

// A repeating row. The letters say how it repeats: AB is red, blue, red, blue;
// AAB is red, red, blue, red, red, blue. The number is how many colors or shapes it draws from.
const colorRow = (unit, n) => ({ kind: 'pattern', unit, of: 'colors', pool: colors(n) });
const shapeRow = (unit, n) => ({ kind: 'pattern', unit, of: 'shapes', pool: SHAPE_IDS.slice(0, n) });

const mix = (...of) => ({ kind: 'mix', of });

// Draws a shape level's doors in different sizes and tilts (1), and proportions too (2).
const varied = (strength, level) =>
  level.kind === 'mix' ? mix(...level.of.map((part) => varied(strength, part))) : { ...level, vary: strength };

// --- The games --------------------------------------------------------------------------

export const GAMES = {
  // Begin with consistent quantity matching, then change one demand at a time.
  // The exact level sequence is a design choice; see the evidence and limits in README.
  numbers: {
    icon: '🔢',
    stickers: ['🐣', '🐥', '🐰', '🐶', '🐱', '🦊', '🐼', '🐯', '🦁', '🐲'],
    plans: {
      // Repeat 1–3 with the same objects before changing layouts or representations.
      // Comparisons and unsupported numerals wait until the older age group.
      3: [
        objects(3, { items: ['strawberry'] }),
        objects(3, { items: ['apple'] }),
        objects(3, { items: ['strawberry'], arrangement: 'cluster' }),
        objects(3, { items: familiarItems, arrangement: 'varied' }),
        objects(3, { items: ['strawberry'], crossItems: ['apple'] }),
        objects(3, { items: familiarItems, crossItems: familiarItems, arrangement: 'varied' }),
        same(3, { items: ['strawberry'], doors: 'dots' }),
        same(3, { items: ['strawberry'], doors: 'both' }),
        objects(4, { items: treasureItems, arrangement: 'varied' }),
        mix(objects(4, { items: treasureItems, arrangement: 'varied' }), objects(4, { items: treasureItems, crossItems: treasureItems }),
          same(4, { items: matchingItems, doors: 'dots' }), same(4, { items: matchingItems, doors: 'both' })),
      ],
      // A picture-matching warm-up, then up to 5, comparisons, and supported numerals.
      4: [
        objects(3),
        objects(5, { items: fruitItems, arrangement: 'varied' }),
        objects(5, { items: fruitItems, crossItems: fruitItems, arrangement: 'varied' }),
        same(5, { items: matchingItems, doors: 'dots' }),
        more(5, 2),
        fewer(5, 2),
        count(5, 'both', matchingItems),
        find(5),
        count(5, undefined, matchingItems),
        mix(count(5, 'both', matchingItems), find(5), compare(5, 1), objects(5, { items: libraryItems, arrangement: 'varied' })),
      ],
      // Counting to 10, what number comes next, bigger amounts, and sums shown with pictures.
      5: [
        count(6),
        count(8),
        count(10),
        after(5),
        after(10),
        compare(10, 2),
        add(5, { oneMore: true, pictures: true }), // 2 + 1, shown with apples
        add(5, withPictures),
        add(10, withPictures),
        mix(count(10), after(10), add(10, withPictures)),
      ],
      // Sums written only as numbers, up to two digits.
      6: [
        add(5),
        add(10),
        mix(add(10), after(10)),
        add(15),
        add(20),
        add(30, { bigFirst: true }), // 23 + 4
        add(50, { bigFirst: true }),
        add(99, { bigFirst: true }),
        add(60, { twoDigit: true }), // 23 + 15
        add(99, { twoDigit: true }),
      ],
    },
  },

  colors: {
    icon: '🎨',
    stickers: ['🌈', '🎈', '🍭', '🦋', '🌻', '🍉', '🧁', '🎨', '🎆', '🦜'],
    plans: {
      3: [
        seeColors(3),
        seeColors(4),
        seeColors(5),
        seeColors(6),
        seeColors(7),
        hearColors(3),
        mix(seeColors(7), hearColors(3)),
        hearColors(4),
        mix(seeColors(7), hearColors(4)),
        hearColors(5),
      ],
      4: [
        seeColors(7),
        hearColors(3),
        hearColors(4),
        hearColors(5),
        hearColors(6),
        mix(seeColors(7), hearColors(6)),
        hearColors(7),
        hearColors(WARM),
        hearColors(COOL),
        mix(hearColors(7), hearColors(WARM), hearColors(COOL)),
      ],
      5: [
        hearColors(5),
        hearColors(7),
        seeColors(10),
        hearColors(8),
        hearColors(9),
        hearColors(10),
        hearColors(WARM),
        hearColors(COOL),
        hearColors(DARK),
        mix(hearColors(10), hearColors(WARM), hearColors(COOL), hearColors(DARK)),
      ],
      6: [
        hearColors(7),
        hearColors(8),
        hearColors(9),
        hearColors(10),
        hearColors(WARM),
        hearColors(COOL),
        hearColors(DARK),
        hearColors(LIGHT),
        mix(hearColors(WARM), hearColors(COOL), hearColors(DARK), hearColors(LIGHT)),
        mix(hearColors(10), hearColors(WARM), hearColors(COOL), hearColors(DARK), hearColors(LIGHT)),
      ],
    },
  },

  // Finding princess things by sight, then by name. Aimed at a three year old.
  princess: {
    icon: '👑',
    stickers: ['👑', '💍', '👗', '👠', '🌹', '💎', '🧚', '🏰', '🦄', '👸'],
    plans: findItPlans(PRINCESS),
  },

  // The same game with animals, and with fruit. A three year old who tried the game
  // loved the princess, color and shape games, which are all of this kind.
  animals: {
    icon: '🐶',
    stickers: ['🐾', '🦴', '🥕', '🧀', '🐚', '🌾', '🍯', '🥜', '🏡', '🎪'],
    plans: findItPlans(ANIMALS),
  },

  fruit: {
    icon: '🍓',
    stickers: ['🥤', '🍧', '🍰', '🧃', '🍦', '🥧', '🍹', '🧺', '🌳', '🥗'],
    plans: findItPlans(FRUIT),
  },

  // Circle, square and triangle come first: those are the shapes expected at three to four.
  // "varied" levels draw the doors in other sizes and tilts: a little at 3 (with a grown-up),
  // regularly at 4, and with other proportions at 5 and 6, when children are expected to
  // name shapes whatever their size and whichever way up they are.
  shapes: {
    icon: '🔷',
    stickers: ['⭐', '💖', '🔶', '🔷', '⚽', '🎲', '🎁', '🚀', '🧩', '🏆'],
    plans: {
      3: [
        seeShapes(3),
        hearShapes(3),
        seeShapes(4),
        seeShapes(5),
        mix(seeShapes(5), hearShapes(3)),
        hearShapes(4),
        seeShapes(6),
        varied(1, mix(seeShapes(6), hearShapes(4))),
        hearShapes(5),
        varied(1, mix(seeShapes(6), hearShapes(5))),
      ],
      4: [
        seeShapes(5),
        hearShapes(4),
        hearShapes(5),
        seeShapes(7),
        hearShapes(6),
        varied(1, mix(seeShapes(7), hearShapes(6))),
        varied(1, hearShapes(7)),
        varied(1, seeShapes(9)),
        varied(1, hearShapes(8)),
        varied(1, mix(seeShapes(9), hearShapes(8))),
      ],
      5: [
        seeShapes(9),
        varied(1, hearShapes(5)),
        varied(1, hearShapes(6)),
        varied(1, hearShapes(7)),
        varied(1, hearShapes(8)),
        varied(1, hearShapes(9)),
        varied(2, hearShapes(ROUND)),
        varied(2, hearShapes(BOXY)),
        varied(2, mix(hearShapes(ROUND), hearShapes(BOXY))),
        varied(2, mix(hearShapes(9), hearShapes(ROUND), hearShapes(BOXY))),
      ],
      6: [
        varied(1, seeShapes(9)),
        varied(1, hearShapes(6)),
        varied(2, hearShapes(7)),
        varied(2, hearShapes(8)),
        varied(2, hearShapes(9)),
        varied(2, hearShapes(ROUND)),
        varied(2, hearShapes(BOXY)),
        varied(2, mix(hearShapes(ROUND), hearShapes(BOXY))),
        varied(2, hearShapes(9)),
        varied(2, mix(hearShapes(9), hearShapes(ROUND), hearShapes(BOXY))),
      ],
    },
  },

  // What comes next in a repeating row. Research from Vanderbilt University found that
  // knowing patterns at four and five goes with doing well in maths years later. Children
  // just starting pre-school found patterns very hard, so there is no plan for age 3.
  patterns: {
    icon: '🧩',
    stickers: ['🐝', '🦓', '🐞', '🐠', '🍬', '🧦', '🚂', '🎏', '🦒', '🐅'],
    plans: {
      4: [
        colorRow('AB', 3),
        colorRow('AB', 5),
        shapeRow('AB', 3),
        mix(colorRow('AB', 7), shapeRow('AB', 5)),
        colorRow('AAB', 5),
        colorRow('ABB', 5),
        shapeRow('AAB', 5),
        shapeRow('ABB', 5),
        mix(colorRow('AAB', 7), colorRow('ABB', 7)),
        mix(colorRow('AB', 7), shapeRow('AB', 5), colorRow('AAB', 7), shapeRow('ABB', 5)),
      ],
      5: [
        colorRow('AB', 7),
        shapeRow('AB', 5),
        colorRow('AAB', 7),
        colorRow('ABB', 7),
        shapeRow('AAB', 5),
        shapeRow('ABB', 5),
        colorRow('ABC', 7),
        shapeRow('ABC', 5),
        colorRow('AABB', 7),
        mix(colorRow('ABC', 7), shapeRow('ABC', 5), colorRow('AABB', 7), colorRow('AAB', 7)),
      ],
      6: [
        colorRow('AAB', 7),
        shapeRow('ABB', 9),
        colorRow('ABC', 10),
        shapeRow('ABC', 9),
        colorRow('AABB', 10),
        shapeRow('AABB', 9),
        colorRow('AABC', 10),
        shapeRow('ABBC', 9),
        colorRow('ABAC', 10),
        mix(colorRow('AABC', 10), shapeRow('ABBC', 9), colorRow('ABAC', 10), shapeRow('AABB', 9)),
      ],
    },
  },
};

export const GAME_IDS = Object.keys(GAMES);

// The sticker a child earns for clearing a level (0 is the first): one for each level of each game.
export const stickerFor = (gameId, level) => GAMES[gameId]?.stickers?.[level] ?? '⭐';

export const ageOrDefault = (age) => (AGES.includes(age) ? age : AGES.includes(CONFIG.age) ? CONFIG.age : AGES[0]);

// The games a child of that age can pick.
export const gamesFor = (age) => GAME_IDS.filter((id) => GAMES[id].plans[ageOrDefault(age)]);

export function gameOrDefault(id, age) {
  const list = gamesFor(age);
  return list.includes(id) ? id : list.includes(CONFIG.game) ? CONFIG.game : list[0];
}

// --- Making a question ------------------------------------------------------------------

const range = (min, max) => Array.from({ length: max - min + 1 }, (_, i) => min + i);

// Two wrong answers close to the right one, never below 1.
function nearby(answer, offsets, max = Infinity) {
  const candidates = offsets.map((o) => answer + o).filter((v) => v >= 1 && v <= max);
  return shuffle(candidates).slice(0, 2);
}

// The little things shown to count. Their names in each language are in src/text.js.
export const ITEMS = {
  apple: '🍎',
  star: '⭐',
  ball: '⚽',
  flower: '🌸',
  strawberry: '🍓',
  butterfly: '🦋',
  frog: '🐸',
  banana: '🍌', pear: '🍐', mango: '🥭', avocado: '🥑',
  crown: '👑', gem: '💎', key: '🔑', wand: '🪄', castle: '🏰',
  bus: '🚌', cup: '☕', backpack: '🎒', spoon: '🥄', tree: '🌳',
};
// Named counting uses the existing recorded vocabulary. New library objects first
// appear in visual quantity matching, whose spoken help counts without naming them.
const ITEM_IDS = ['apple', 'star', 'ball', 'flower', 'strawberry', 'butterfly', 'frog'];

// Fingers are shown as pictures of hands (public/art/hands) instead of a row of little things.
// FINGER_SHARE is how often a counting question uses them: 0 never, 1 always.
export const FINGERS = 'fingers';
const FINGER_SHARE = 0.35;
const anyItem = () => (Math.random() < FINGER_SHARE ? FINGERS : ITEM_IDS[rand(0, ITEM_IDS.length - 1)]);

// A small number, and two other small numbers to put on the wrong doors.
function amount(max, min = 1) {
  const answer = rand(min, max);
  const wrong =
    max <= 5
      ? shuffle(range(1, max).filter((n) => n !== answer)).slice(0, 2)
      : nearby(answer, [-2, -1, 1, 2], max);
  return { answer, wrong };
}

// Each level chooses its representation explicitly. Only review levels mix formats.
function makeSame({ max, min, doors = 'dots', items, crossItems, arrangement = 'row' }) {
  const { answer, wrong } = amount(max, min);
  const item = items ? items[rand(0, items.length - 1)] : anyItem();
  const alternatives = crossItems?.filter(other => other !== item);
  const doorItem = alternatives?.length ? alternatives[rand(0, alternatives.length - 1)] : item;
  const doorLayout = arrangement === 'varied' ? (Math.random() < 0.5 ? 'row' : 'cluster') : arrangement;
  return { kind: 'same', text: `same ${answer} ${item} ${doorItem} ${doors}`, item, doors, answer, wrong,
    ...(doors === 'objects' ? { doorItem, doorLayout } : {}) };
}

// Things in the banner, numbers on the doors (doors: 'both' adds the dots under each number).
function makeCount({ max, min, doors, items }) {
  const { answer, wrong } = amount(max, min);
  return { kind: 'count', text: `count ${answer}`, item: items ? items[rand(0, items.length - 1)] : anyItem(), doors, answer, wrong };
}

// Three doors of dots: pick the one with the most (or the fewest).
// "gap" is how far ahead the right door must be, so early levels are easy to see.
function makeCompare({ kind: asked, max, gap = 1 }) {
  // A "compare" level asks for more half the time and fewer the other half.
  const kind = asked === 'compare' ? (Math.random() < 0.5 ? 'more' : 'fewer') : asked;
  let amounts = kind === 'more' ? [1, 2, max] : [1, max - 1, max];
  for (let tries = 0; tries < 200; tries++) {
    const three = shuffle(range(1, max)).slice(0, 3).sort((a, b) => a - b);
    const lead = kind === 'more' ? three[2] - three[1] : three[1] - three[0];
    if (lead >= gap) {
      amounts = three;
      break;
    }
  }
  const answer = kind === 'more' ? amounts[2] : amounts[0];
  return {
    kind,
    text: `${kind} ${amounts.join(' ')}`,
    doors: 'dots',
    answer,
    wrong: amounts.filter((n) => n !== answer),
  };
}

// A number in the banner, dots on the doors.
function makeFind({ max, min }) {
  const { answer, wrong } = amount(max, min);
  return { kind: 'find', text: `find ${answer}`, doors: 'dots', answer, wrong };
}

// The banner counts up to a number ("3, 4, 5, ?"); numbers on the doors.
function makeAfter({ max }) {
  const n = rand(1, max - 1);
  const answer = n + 1;
  return { kind: 'after', text: `after ${n}`, n, answer, wrong: nearby(answer, [-2, -1, 1, 2]) };
}

function addends({ maxSum, oneMore, bigFirst, twoDigit }) {
  if (oneMore) return [rand(1, maxSum - 1), 1];
  if (twoDigit) {
    const a = rand(10, maxSum - 10);
    return shuffle([a, rand(10, maxSum - a)]);
  }
  if (bigFirst) return [rand(10, maxSum - 9), rand(1, 9)];
  if (maxSum > 10) {
    const a = rand(3, 10);
    return shuffle([a, rand(2, Math.min(10, maxSum - a))]);
  }
  const a = rand(1, maxSum - 1);
  return shuffle([a, rand(1, maxSum - a)]);
}

function makeAdd(level) {
  const [a, b] = addends(level);
  const answer = a + b;
  const offsets = level.maxSum > 20 ? [-10, -2, -1, 1, 2, 10] : [-2, -1, 1, 2];
  return {
    kind: 'add',
    text: `${a} + ${b}`,
    a,
    b,
    answer,
    pictures: level.pictures === true,
    wrong: nearby(answer, offsets),
  };
}

function makeColor({ colors: pool, show }) {
  const [answer, ...others] = shuffle(pool);
  return { kind: 'color', text: `color ${answer}`, answer, show: show !== false, paint: true, wrong: others.slice(0, 2) };
}

// One thing or shape to find among three. "show" shows it; without it, only its name is said.
function makePick({ kind, pool, show, vary }) {
  const [answer, ...others] = shuffle(pool);
  const wrong = others.slice(0, 2);
  return {
    kind,
    text: `${kind} ${answer}`,
    doors: kind === 'thing' ? 'things' : 'shapes',
    answer,
    show: show !== false,
    wrong,
    // On a varied level the banner still shows the usual drawing, so finding the door
    // means knowing the shape, not matching a picture.
    ...(vary ? { forms: Object.fromEntries([answer, ...wrong].map((id) => [id, formFor(id, vary)])) } : {}),
  };
}

// A repeating row with its next piece missing. The row is long enough to see it repeat,
// and short enough to fit in the banner. The wrong doors are the other pieces of the row,
// which are the tempting mistakes.
function makePattern({ unit, of, pool }) {
  const letters = [...new Set(unit)];
  const picked = shuffle(pool);
  const core = [...unit].map((letter) => picked[letters.indexOf(letter)]);
  const shown = rand(unit.length + 2, Math.min(7, unit.length * 2 + 1));
  const sequence = Array.from({ length: shown }, (_, i) => core[i % unit.length]);
  const answer = core[shown % unit.length];
  const others = [...picked.slice(0, letters.length).filter((piece) => piece !== answer), ...picked.slice(letters.length)];
  return {
    kind: 'pattern',
    text: `pattern ${sequence.join(' ')}`,
    of,
    sequence,
    answer,
    doors: of === 'shapes' ? 'shapes' : undefined,
    paint: of === 'colors', // the doors themselves are the colors
    wrong: others.slice(0, 2),
  };
}

const MAKERS = {
  thing: makePick,
  shape: makePick,
  same: makeSame,
  count: makeCount,
  find: makeFind,
  compare: makeCompare,
  more: makeCompare,
  fewer: makeCompare,
  after: makeAfter,
  add: makeAdd,
  color: makeColor,
  pattern: makePattern,
};

function makeFrom(spec) {
  let level = spec;
  while (level.kind === 'mix') level = level.of[rand(0, level.of.length - 1)];
  const q = MAKERS[level.kind](level);
  if (!q.kind) q.kind = level.kind;
  return q;
}

// Builds the next question for a level (0 is the first), with the three door choices
// already shuffled. previousText avoids asking the same thing twice in a row.
export function makeQuestion(gameId, age, levelIndex, previousText = '', results = []) {
  const who = ageOrDefault(age);
  const plan = GAMES[gameOrDefault(gameId, who)].plans[who];
  const index = Math.min(plan.length - 1, Math.max(0, levelIndex));
  let spec = plan[index];
  // Age four: a short familiar opening, then a modest stretch earned by three
  // consecutive successes. Keep the same task and representation; a miss resets
  // the support immediately. This is playtest tuning, not an assessment of ability.
  if (who === 4 && results.length >= 3 && results.slice(-3).every(result => result === true)) {
    const next = plan[index + 1];
    if (['same', 'count', 'find'].includes(spec.kind)) {
      const compatible = next?.kind === spec.kind && next.doors === spec.doors
        && Boolean(next.crossItems) === Boolean(spec.crossItems);
      const max = compatible ? Math.min(spec.max + 1, next.max) : spec.max;
      spec = { ...spec, max, min: Math.ceil(max * 0.6) };
    } else if (['more', 'fewer'].includes(spec.kind)) {
      spec = { ...spec, gap: Math.max(1, (spec.gap ?? 1) - 1) };
    } else if (['color', 'thing', 'shape'].includes(spec.kind) && next?.kind === spec.kind && next.show === spec.show) {
      const key = spec.kind === 'color' ? 'colors' : 'pool';
      const extra = next[key].find(item => !spec[key].includes(item));
      if (extra) spec = { ...spec, [key]: [...spec[key], extra] };
    }
  }
  let q = makeFrom(spec);
  for (let tries = 0; tries < 8 && q.text === previousText; tries++) q = makeFrom(spec);

  const choices = shuffle([q.answer, ...q.wrong]);
  const { wrong, ...question } = q;
  return { ...question, choices, correctIndex: choices.indexOf(q.answer) };
}
