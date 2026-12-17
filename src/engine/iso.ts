type Point = { x: number; y: number };
export function project(x: number, y: number, tile = 128) {
  return [((x - y) * tile) / 2, ((x + y) * tile) / 4];
}
// Grounded square footprints only. For overlapping horizontal projections,
// |dx-dy| < 2*(r1+r2). If dx >= r1+r2, then dx+dy > 0.
// The same holds for y separation. Height extends upward only.
export function depth(a: Point, b: Point) {
  return a.x - b.x + (a.y - b.y);
}
export function unproject(x: number, y: number, tile = 128) {
  return [(x + 2 * y) / tile, (2 * y - x) / tile];
}
