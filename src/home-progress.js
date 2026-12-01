// Small, persistent character worlds. Practice earns a choice, never a currency.
import { castleColor } from './castle-colors.js';
export const HOME_SLOTS = 18;
export const HOME_IDS = ['apple', 'princess', 'dino', 'ninja'];
export const HOME_SPOTS = [[-3, 1.3], [-3, -1.4], [2.8, 1.4], [3, -1.4], [-1.7, 3.6], [1.2, 3.6],
  ...Array.from({ length: 3 }, () => [[-2.3, -2.3], [2.3, -2.3], [-2.3, 2.3], [2.3, 2.3]]).flat()];
export const homeYard = slot => slot < 6 ? 0 : 1 + Math.floor((slot - 6) / 4);
export const HOME_RADIUS = 4.1; // leaves room for each decoration inside the island edge
export const HOME_ITEMS = {
  flowers: { kind: 'flowers', color: '#f279b3', en: 'Flowers', es: 'Flores', icon: '🌸' },
  mushrooms: { kind: 'mushrooms', color: '#ec7971', en: 'Mushrooms', es: 'Hongos', icon: '🍄' },
  ferns: { kind: 'ferns', color: '#38a580', en: 'Ferns', es: 'Helechos', icon: '🌿' },
  bamboo: { kind: 'bamboo', color: '#61b769', en: 'Bamboo', es: 'Bambú', icon: '🌿' },
  appleTree: { kind: 'tree', color: '#75bd6a', en: 'Apple tree', es: 'Manzano', icon: '🌳' },
  blossomTree: { kind: 'tree', color: '#f2a3c6', en: 'Blossom tree', es: 'Árbol en flor', icon: '🌳' },
  palm: { kind: 'palm', color: '#52b98a', en: 'Palm tree', es: 'Palmera', icon: '🌴' },
  pond: { kind: 'pond', color: '#63cbe5', en: 'Little pond', es: 'Estanque', icon: '💧' },
  fountain: { kind: 'fountain', color: '#89d7ef', en: 'Fountain', es: 'Fuente', icon: '💧' },
  lanterns: { kind: 'lanterns', color: '#ffb55b', en: 'Lanterns', es: 'Faroles', icon: '🏮' },
  stars: { kind: 'stars', color: '#ffdb69', en: 'Star lights', es: 'Luces de estrellas', icon: '⭐' },
  eggs: { kind: 'eggs', color: '#9edbd0', en: 'Dinosaur nest', es: 'Nido de dinosaurio', icon: '🥚' },
  rainbow: { kind: 'rainbow', color: '#f3a1cd', en: 'Rainbow arch', es: 'Arcoíris', icon: '🌈' },
  windmill: { kind: 'windmill', color: '#a8a1ee', en: 'Windmill', es: 'Molino', icon: '🌼' },
  picnic: { kind: 'picnic', color: '#ee9478', en: 'Picnic table', es: 'Mesa de picnic', icon: '🧺' },
  drums: { kind: 'drums', color: '#d98a72', en: 'Drums', es: 'Tambores', icon: '🥁' },
  ball: { kind: 'ball', color: '#8bb3f1', en: 'Play ball', es: 'Pelota', icon: '⚽' },
  bridge: { kind: 'bridge', color: '#e7b779', en: 'Little bridge', es: 'Puente', icon: '🌈' },
  slide: { kind: 'slide', color: '#72b9e6', en: 'Slide', es: 'Resbaladilla', icon: '🌈' },
  swing: { kind: 'swing', color: '#f1ac79', en: 'Swing', es: 'Columpio', icon: '🌳' },
  tower: { kind: 'tower', color: '#84a6d6', en: 'Lookout tower', es: 'Torre mirador', icon: '⭐' },
  rocket: { kind: 'rocket', color: '#f28f91', en: 'Toy rocket', es: 'Cohete de juguete', icon: '⭐' },
  train: { kind: 'train', color: '#78b9a3', en: 'Toy train', es: 'Tren de juguete', icon: '⚽' },
  well: { kind: 'well', color: '#b39bcf', en: 'Wishing well', es: 'Pozo de deseos', icon: '💧' },
  treasure: { kind: 'treasure', color: '#d99d59', en: 'Treasure chest', es: 'Cofre del tesoro', icon: '⭐' },
  flowerbed: { kind: 'flowerbed', color: '#f294bd', en: 'Flower garden', es: 'Jardín de flores', icon: '🌸' },
  lawn: { kind: 'lawn', color: '#8bc46c', en: 'New grassy land', es: 'Nuevo terreno verde', icon: '🌿' },
};
const common = [['flowers', 'mushrooms'], ['appleTree', 'blossomTree'], ['pond', 'fountain'],
  ['lanterns', 'stars'], ['rainbow', 'windmill'], ['picnic', 'ball']];
const future = [['bridge', 'rainbow'], ['slide', 'swing'], ['tower', 'rocket'], ['flowerbed', 'mushrooms'],
  ['train', 'picnic'], ['well', 'fountain'], ['treasure', 'eggs'], ['windmill', 'lanterns'],
  ['rocket', 'tower'], ['swing', 'slide'], ['pond', 'bridge'], ['stars', 'train']];
export const HOME_THEMES = {
  apple: { en: 'Apple’s castle', es: 'Castillo de Manzana', sky: '#dff2e2', floor: '#9cce7e', landmark: 'grove', projects: common },
  princess: { en: 'Princess’s castle', es: 'Castillo de la princesa', sky: '#eee1f6', floor: '#9cd6b4', landmark: 'castle', projects: common },
  dino: { en: 'Dinosaur’s castle', es: 'Castillo del dinosaurio', sky: '#d5edf0', floor: '#8fc6a0', landmark: 'grove',
    projects: [['ferns', 'flowers'], ['palm', 'appleTree'], ['pond', 'fountain'], ['eggs', 'stars'], ['rainbow', 'windmill'], ['ball', 'drums']] },
  ninja: { en: 'Ninja’s castle', es: 'Castillo del ninja', sky: '#dcebed', floor: '#9ac9ac', landmark: 'bamboo',
    projects: [['bamboo', 'flowers'], ['blossomTree', 'palm'], ['pond', 'fountain'], ['lanterns', 'stars'], ['rainbow', 'windmill'], ['drums', 'picnic']] },
};
for (const theme of Object.values(HOME_THEMES)) theme.projects = [...theme.projects, ...future];

const validChoice = (_, choice) => choice === 0 || choice === 1;

export function restoreHome(saved) {
  const earned = Number.isFinite(saved?.earned) ? Math.min(HOME_SLOTS, Math.max(0, Math.floor(saved.earned))) : 0;
  const pieces = Array.from({ length: HOME_SLOTS }, (_, slot) =>
    slot < earned && validChoice(slot, saved?.pieces?.[slot]) ? saved.pieces[slot] : null);
  const rounds = Number.isFinite(saved?.rounds) ? Math.max(earned, Math.min(100000, Math.floor(saved.rounds))) : earned;
  const expanded = courtyardCount({ rounds }) - 1;
  // Existing saves keep their open land; only newly earned expansions need a reveal.
  const expansionsSeen = Number.isFinite(saved?.expansionsSeen) ? Math.max(0, Math.min(expanded, Math.floor(saved.expansionsSeen))) : expanded;
  return { earned, rounds, expansionsSeen, color: castleColor(saved?.color), blocks: restoreBlocks(saved?.blocks, rounds), pieces, positions: pieces.map((piece, slot) => {
    const point = saved?.positions?.[slot];
    return piece !== null && validPoint(point) && Math.hypot(...point) <= HOME_RADIUS + 0.01 ? [...point] : null;
  }) };
}

const validPoint = point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite);
export const homePosition = (home, slot) => [...(home.positions?.[slot] ?? HOME_SPOTS[slot])];

// Keep decorations on land and clear of the house, the character and one another.
// Nearby open space is forgiving: a child never has to hit a precise drop target.
export function fitHomePosition(home, slot, point) {
  if (!validPoint(point)) return null;
  const radius = Math.hypot(...point), scale = radius > HOME_RADIUS ? HOME_RADIUS / radius : 1;
  const desired = point.map(n => n * scale);
  const yard = homeYard(slot);
  const open = ([x, z]) => Math.hypot(x, z) <= HOME_RADIUS + 0.001
    && (yard !== 0 || (Math.hypot(x, z + 2.4) >= 1.85 && Math.hypot(x, z - 1.05) >= 1.35
    && !(Math.abs(x) < 2.65 && z > -3.95 && z < -.9)))
    && (home.blocks ?? []).every(block => block.yard !== yard || Math.hypot(x - block.x * BLOCK_STEP, z - block.z * BLOCK_STEP) >= 1.2)
    && home.pieces.every((piece, other) => {
      if (piece === null || other === slot || homeYard(other) !== yard) return true;
      const [px, pz] = homePosition(home, other);
      return Math.hypot(x - px, z - pz) >= 1.55;
    });
  if (open(desired)) return desired;
  for (let distance = 0.15; distance < 9; distance += 0.15) {
    for (let i = 0; i < 32; i++) {
      const angle = i * Math.PI / 16;
      const candidate = [desired[0] + Math.cos(angle) * distance, desired[1] + Math.sin(angle) * distance];
      if (open(candidate)) return candidate;
    }
  }
  return null;
}

export function moveHomePiece(home, slot, point) {
  const next = restoreHome(home);
  if (!Number.isInteger(slot) || slot < 0 || slot >= next.earned || next.pieces[slot] === null) return null;
  const fitted = fitHomePosition(next, slot, point);
  if (!fitted) return null;
  next.positions[slot] = fitted;
  return next;
}

export function cleanHomes(saved) {
  return Object.fromEntries([3, 4, 5].map(age => [age, Object.fromEntries(
    HOME_IDS.map(id => [id, restoreHome(saved?.[age]?.[id])]),
  )]));
}

export function nextHomeGift(home) {
  return home.pieces.findIndex((piece, slot) => slot < home.earned && piece === null);
}

// A saved, unopened gift always leads to the same choices on the reward and island screens.
export function homeReward(character, home) {
  const theme = HOME_THEMES[character];
  if (!theme) return null;
  if (home.expansionsSeen < courtyardCount(home) - 1) return { kind: 'expansion', yard: home.expansionsSeen + 1, slot: null, items: ['lawn'] };
  const slot = nextHomeGift(home);
  if (slot >= 0) return { kind: 'gift', slot, items: [...theme.projects[slot]] };
  const items = home.pieces.flatMap((choice, i) => choice === null ? [] : [theme.projects[i][choice]]);
  return items.length ? { kind: 'visit', slot: null, items: items.slice(-2) } : null;
}

export function futureHomeReward(character, home) {
  const theme = HOME_THEMES[character];
  if (!theme) return null;
  if (home.rounds < 9 && (home.rounds + 1) % 3 === 0) return { kind: 'expansion', items: ['lawn'] };
  return home.earned < HOME_SLOTS ? { kind: 'gift', items: [...theme.projects[home.earned]] } : null;
}

export function chooseHomePiece(home, slot, choice) {
  const next = restoreHome(home);
  if (!Number.isInteger(slot) || slot < 0 || slot >= next.earned || !validChoice(slot, choice)) return null;
  next.pieces[slot] = choice;
  if (home.pieces[slot] === null) {
    next.positions[slot] = fitHomePosition(next, slot, HOME_SPOTS[slot]);
    if (!next.positions[slot]) return null;
  }
  return next;
}

export const BLOCK_STEP = 0.95;
export const BLOCK_HEIGHT = 0.72;
export const BLOCK_KINDS = ['stone', 'rose', 'grass'];
export const BLOCK_LIMIT = 100; // per yard; bound draw calls and stored data
export const courtyardCount = home => Math.min(4, 1 + Math.floor((home.rounds ?? home.earned ?? 0) / 3));

function restoreBlocks(raw, rounds) {
  const result = [], cells = new Set();
  if (!Array.isArray(raw)) return result;
  const yards = courtyardCount({ rounds });
  for (const b of raw.slice(0, BLOCK_LIMIT * 4).filter(b => b && typeof b === 'object').sort((a, b) => a.h - b.h)) {
    if (![b.yard, b.x, b.z, b.h].every(Number.isInteger) || b.yard < 0 || b.yard >= yards
      || Math.abs(b.x) > 4 || Math.abs(b.z) > 4 || b.h < 0 || b.h >= 3 || !BLOCK_KINDS.includes(b.kind)) continue;
    const key = `${b.yard},${b.x},${b.z},${b.h}`;
    if (cells.has(key) || (b.h && !cells.has(`${b.yard},${b.x},${b.z},${b.h - 1}`))
      || result.filter(block => block.yard === b.yard).length >= BLOCK_LIMIT) continue;
    cells.add(key); result.push({ yard: b.yard, x: b.x, z: b.z, h: b.h, kind: b.kind });
  }
  return result;
}

export function homeBlockTarget(home, yard, point, kind) {
  if (!Number.isInteger(yard) || yard < 0 || yard >= courtyardCount(home) || !validPoint(point)
    || (!BLOCK_KINDS.includes(kind) && kind !== 'erase')) return null;
  const x = Math.round(point[0] / BLOCK_STEP), z = Math.round(point[1] / BLOCK_STEP);
  if (Math.abs(x) > 4 || Math.abs(z) > 4) return null;
  const stack = home.blocks.filter(b => b.yard === yard && b.x === x && b.z === z);
  if (kind === 'erase') {
    if (!stack.length) return null;
    return { x, z, stack };
  }
  if (stack.length >= 3 || home.blocks.filter(b => b.yard === yard).length >= BLOCK_LIMIT) return null;
  const wx = x * BLOCK_STEP, wz = z * BLOCK_STEP;
  // Leave the character, keep, entrance and gift plots visible and usable.
  if (yard === 0 && (Math.hypot(wx, wz - 1.05) < 1.35 || (Math.abs(wx) < .7 && wz > 3.2))) return null;
  if (yard === 0 && (Math.hypot(wx, wz + 2.4) < 2.1
    || (Math.abs(wx) < 2.65 && wz > -3.95 && wz < -.9)
    )) return null;
  if (HOME_SPOTS.some((_, slot) => {
    if (homeYard(slot) !== yard || (yard !== 0 && home.pieces[slot] === null)) return false;
    const [px, pz] = homePosition(home, slot); return Math.hypot(wx - px, wz - pz) < 1.15;
  })) return null;
  return { x, z, stack };
}

export function changeHomeBlock(home, yard, point, kind) {
  const next = restoreHome(home), cell = homeBlockTarget(next, yard, point, kind);
  if (!cell) return null;
  const { x, z, stack } = cell;
  if (kind === 'erase') {
    next.blocks = next.blocks.filter(b => b !== stack[stack.length - 1]); return next;
  }
  next.blocks.push({ yard, x, z, h: stack.length, kind });
  return next;
}
