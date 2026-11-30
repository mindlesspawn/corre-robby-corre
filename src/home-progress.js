// Small, persistent character worlds. Practice earns a choice, never a currency.
export const HOME_SLOTS = 6;
export const HOME_IDS = ['apple', 'princess', 'dino', 'ninja'];
export const HOME_SPOTS = [[-3, 1.3], [-3, -1.4], [2.8, 1.4], [3, -1.4], [-1.7, 3.6], [1.2, 3.6]];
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
};
const common = [['flowers', 'mushrooms'], ['appleTree', 'blossomTree'], ['pond', 'fountain'],
  ['lanterns', 'stars'], ['rainbow', 'windmill'], ['picnic', 'ball']];
export const HOME_THEMES = {
  apple: { en: 'Apple’s orchard', es: 'Huerto de Manzana', sky: '#dff2e2', floor: '#9cce7e', landmark: 'grove', projects: common },
  princess: { en: 'Princess’s garden', es: 'Jardín de la princesa', sky: '#eee1f6', floor: '#9cd6b4', landmark: 'castle', projects: common },
  dino: { en: 'Dinosaur’s meadow', es: 'Prado del dinosaurio', sky: '#d5edf0', floor: '#8fc6a0', landmark: 'grove',
    projects: [['ferns', 'flowers'], ['palm', 'appleTree'], ['pond', 'fountain'], ['eggs', 'stars'], ['rainbow', 'windmill'], ['ball', 'drums']] },
  ninja: { en: 'Ninja’s garden', es: 'Jardín del ninja', sky: '#dcebed', floor: '#9ac9ac', landmark: 'bamboo',
    projects: [['bamboo', 'flowers'], ['blossomTree', 'palm'], ['pond', 'fountain'], ['lanterns', 'stars'], ['rainbow', 'windmill'], ['drums', 'picnic']] },
};

export function restoreHome(saved) {
  const earned = Number.isFinite(saved?.earned) ? Math.min(HOME_SLOTS, Math.max(0, Math.floor(saved.earned))) : 0;
  const pieces = Array.from({ length: HOME_SLOTS }, (_, slot) =>
    slot < earned && [0, 1].includes(saved?.pieces?.[slot]) ? saved.pieces[slot] : null);
  return { earned, pieces, positions: pieces.map((piece, slot) => {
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
  const open = ([x, z]) => Math.hypot(x, z) <= HOME_RADIUS + 0.001
    && Math.hypot(x, z + 2.4) >= 1.85 && Math.hypot(x, z - 1.05) >= 1.35
    && home.pieces.every((piece, other) => {
      if (piece === null || other === slot) return true;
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
  return homePosition(home, slot);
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

// A saved, unopened gift always leads to the same two choices on the reward and island screens.
export function homeReward(character, home) {
  const theme = HOME_THEMES[character];
  if (!theme) return null;
  const slot = nextHomeGift(home);
  if (slot >= 0) return { kind: 'gift', slot, items: [...theme.projects[slot]] };
  const items = home.pieces.flatMap((choice, i) => choice === null ? [] : [theme.projects[i][choice]]);
  return items.length ? { kind: 'visit', slot: null, items: items.slice(-2) } : null;
}

export function chooseHomePiece(home, slot, choice) {
  const next = restoreHome(home);
  if (!Number.isInteger(slot) || slot < 0 || slot >= next.earned || ![0, 1].includes(choice)) return null;
  next.pieces[slot] = choice;
  if (home.pieces[slot] === null) next.positions[slot] = fitHomePosition(next, slot, HOME_SPOTS[slot]);
  return next;
}
