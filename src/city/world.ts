export const tile = 128,
  size = 512,
  blocks = Math.floor(size / 5);
export type Item = {
  x: number;
  y: number;
  r: number;
  kind: number;
  levels: number;
  reverse?: boolean;
  stopped?: boolean;
};
export function lots() {
  const result: Item[] = [];
  for (let i = 0; i < blocks; i++)
    for (let j = 0; j < blocks; j++) {
      const seed = i * 17 + j * 31 + i * j * 3;
      for (let k = 0; k < 4; k++) {
        const kind = (seed + k * 7) % 10;
        result.push({
          x: i * 5 + 2 + (k % 2) * 2,
          y: j * 5 + 2 + Math.floor(k / 2) * 2,
          r: 0.82,
          kind: kind < 4 ? 0 : kind < 7 ? 1 : kind === 7 ? 2 : 3,
          levels: kind >= 8 ? 0 : kind === 7 ? 2 : 1 + ((seed + k * 3) % 5),
        });
      }
    }
  return result;
}
export function grow(city: Item[], step: number) {
  const lot = city[(step * 53) % city.length];
  const before = lot.levels;
  if (lot.kind < 3)
    lot.levels = Math.min(lot.kind === 2 ? 3 : 8, lot.levels + 1);
  return lot.kind === 0 ? (lot.levels - before) * 12 : 0;
}
