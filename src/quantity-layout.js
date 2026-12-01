// Evenly sized pictures, with generous gaps. Every door uses the same arrangement.
// The first lessons use a centered row, matching the question banner.
export function objectLayout(count, arrangement = 'row') {
  const n = Math.max(1, Math.min(5, Math.round(count)));
  if (arrangement === 'cluster') {
    return {
      1: [[0.5, 0.5]],
      2: [[0.5, 0.3], [0.5, 0.7]],
      3: [[0.5, 0.28], [0.3, 0.7], [0.7, 0.7]],
      4: [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]],
      5: [[0.25, 0.25], [0.75, 0.25], [0.5, 0.5], [0.25, 0.75], [0.75, 0.75]],
    }[n];
  }
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / 3);
    const columns = Math.min(3, n - row * 3);
    return [0.5 + (i % 3 - (columns - 1) / 2) * 0.32, n <= 3 ? 0.5 : 0.3 + row * 0.4];
  });
}
