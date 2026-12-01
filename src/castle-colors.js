// Color is a preference, independent of character, age, rewards and purchases.
export const CASTLE_COLORS = {
  default: null,
  pink: { stone: '#f0c5d7', trim: '#dc74a7', accent: '#ed81bb' },
  blue: { stone: '#afcce4', trim: '#518fcf', accent: '#619fe8' },
  green: { stone: '#cee0af', trim: '#71aa67', accent: '#88c46d' },
  purple: { stone: '#d5c4ed', trim: '#9b75cd', accent: '#b38de8' },
  orange: { stone: '#f3d4ad', trim: '#d99853', accent: '#edac62' },
};
export const castleColor = value => typeof value === 'string' && Object.hasOwn(CASTLE_COLORS, value) ? value : 'default';
