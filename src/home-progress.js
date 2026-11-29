// Small, persistent character worlds. Practice earns a choice, never a currency.
export const HOME_SLOTS = 6;
export const HOME_IDS = ['apple', 'princess', 'dino', 'ninja'];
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
  return { earned, pieces: Array.from({ length: HOME_SLOTS }, (_, slot) =>
    slot < earned && [0, 1].includes(saved?.pieces?.[slot]) ? saved.pieces[slot] : null) };
}

export function cleanHomes(saved) {
  return Object.fromEntries([3, 4, 5].map(age => [age, Object.fromEntries(
    HOME_IDS.map(id => [id, restoreHome(saved?.[age]?.[id])]),
  )]));
}

export function nextHomeGift(home) {
  return home.pieces.findIndex((piece, slot) => slot < home.earned && piece === null);
}

export function chooseHomePiece(home, slot, choice) {
  const next = restoreHome(home);
  if (!Number.isInteger(slot) || slot < 0 || slot >= next.earned || ![0, 1].includes(choice)) return null;
  next.pieces[slot] = choice;
  return next;
}
