// Saved coordinates stay local to each section, so existing creations survive expansion.
export const WORLD_SCALE = 1.8;
export const SECTION_SIZE = 10.5 * WORLD_SCALE;
export const SECTION_ORIGINS = [[0, 0], [SECTION_SIZE, 0], [0, -SECTION_SIZE], [SECTION_SIZE, -SECTION_SIZE]];
export const sectionOrigin = yard => SECTION_ORIGINS[yard] ?? SECTION_ORIGINS[0];
export const toWorldPoint = (yard, point) => point.map((n, i) => n * WORLD_SCALE + sectionOrigin(yard)[i]);
export function worldSection(point, count) {
  if (!Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)) return null;
  for (let yard = 0; yard < count; yard++) {
    const local = point.map((n, i) => (n - sectionOrigin(yard)[i]) / WORLD_SCALE);
    if (local.every(n => Math.abs(n) <= 5.25)) return { yard, point: local };
  }
  return null;
}
export function sectionNeighbors(yard, count) {
  const [x, z] = sectionOrigin(yard);
  const has = (dx, dz) => SECTION_ORIGINS.slice(0, count).some(([px, pz]) => Math.abs(px - x - dx) < .01 && Math.abs(pz - z - dz) < .01);
  return { left: has(-SECTION_SIZE, 0), right: has(SECTION_SIZE, 0), back: has(0, -SECTION_SIZE), front: has(0, SECTION_SIZE) };
}
export function worldBounds(count) {
  const points = SECTION_ORIGINS.slice(0, count), half = SECTION_SIZE / 2;
  return { minX: Math.min(...points.map(p => p[0])) - half, maxX: Math.max(...points.map(p => p[0])) + half,
    minZ: Math.min(...points.map(p => p[1])) - half, maxZ: Math.max(...points.map(p => p[1])) + half };
}
