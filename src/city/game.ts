import { traffic } from "./traffic.ts";
import { Cache, type Frame, type Scene, type View } from "../engine/index.ts";
import { depth, project, unproject } from "../engine/iso.ts";
import { biomes, type Biome } from "./biomes.ts";
import { blocks, size, lots, grow, type Item } from "./world.ts";
import { ground, sprite, person, variant, car } from "./art.ts";

export class City implements Scene {
  initialView = { x: 0, y: size * 32, zoom: 0.8 };
  get background() {
    return biomes[this.biome].sky;
  }
  chunks = 0;
  private activeBiome?: Biome;
  private cache = new Cache<HTMLCanvasElement>();
  biome: Biome = "Temperate";
  walkers = 108;
  growthRate = 1;
  city = lots();
  population = this.countResidents();
  private countResidents() {
    return this.city.reduce(
      (n, p) => n + (p.kind === 0 ? p.levels * 12 : 0),
      0,
    );
  }
  private progress = 0;
  private step = 0;
  reset() {
    this.city = lots();
    this.population = this.countResidents();
    this.progress = this.step = 0;
  }
  update(seconds: number) {
    this.progress += (seconds * this.growthRate) / 2;
    while (this.progress >= 1) {
      this.population += grow(this.city, ++this.step);
      this.progress--;
    }
  }

  constrain(view: View) {
    const offset = Math.min(size * 32, Math.abs(view.x) / 2);
    view.y = Math.max(offset, Math.min(size * 64 - offset, view.y));
    const limit = 2 * Math.min(view.y, size * 64 - view.y);
    view.x = Math.max(-limit, Math.min(limit, view.x));
  }
  stats(fps: number) {
    const { population, chunks } = this;
    return (
      population.toLocaleString() +
      " residents   ·   " +
      chunks +
      " chunks   ·   " +
      fps +
      " FPS"
    );
  }
  draw({ clock, c, visible, bounds }: Frame) {
    const { city, cache } = this;
    if (this.activeBiome !== this.biome) {
      cache.clear();
      this.activeBiome = this.biome;
    }

    const [cx, cy] = unproject(
      (bounds.left + bounds.right) / 2,
      (bounds.top + bounds.bottom) / 2,
    );
    // Expand by one chunk plus maximum sprite overhang.
    const span =
      (bounds.right - bounds.left) / 256 +
      (bounds.bottom - bounds.top) / 128 +
      11;
    let chunks = 0;
    const queue: Item[] = [];
    for (
      let i = Math.max(0, Math.floor((cx - span) / 5));
      i <= Math.min(blocks, Math.floor((cx + span) / 5));
      i++
    )
      for (
        let j = Math.max(0, Math.floor((cy - span) / 5));
        j <= Math.min(blocks, Math.floor((cy + span) / 5));
        j++
      ) {
        const [x, y] = project(i * 5, j * 5);
        if (!visible(x, y + 60, 520, 440)) continue;
        if (visible(x, y + 160, 320, 160)) {
          const cols = Math.min(5, size - i * 5),
            rows = Math.min(5, size - j * 5);
          const chunk = cache.get("ground" + cols + rows, () =>
            ground(this.biome, cols, rows),
          );
          c.drawImage(chunk, x - 320, y);
          chunks++;
        }
        if (i < blocks && j < blocks) {
          const start = (i * blocks + j) * 4;
          for (let k = start; k < start + 4; k++) {
            const p = city[k],
              [px, py] = project(p.x, p.y);
            if (visible(px, py - 90, 108, 155)) queue.push(p);
          }
        }
        traffic(i, j, clock.simulation, this.walkers, queue);
      }
    for (const p of queue.sort(depth)) {
      const [x, y] = project(p.x, p.y);
      if (p.kind >= 4 && !visible(x, y, 24, 24)) continue;
      c.save();
      c.translate(x, y);
      if (p.kind === 5) car(c, p.levels, p.reverse, p.stopped);
      else if (p.kind === 4)
        person(
          c,
          clock.paused ? 0 : clock.animation * 10 + p.levels,
          p.levels,
          p.reverse,
        );
      else {
        const key = p.kind + "-" + p.levels + "-" + variant(p);

        const image = cache.get(key + this.biome, () => sprite(p, this.biome));
        c.drawImage(image, -108, 56 - image.height / 2, 216, image.height / 2);
        if (p.kind === 1 && this.biome === "Temperate") {
          c.fillStyle = Math.sin(clock.animation * 4) > 0 ? "#ff4949" : "#fff";
          c.fillRect(
            -16,
            -p.levels * 20 - 43 - (p.levels >= 3 ? 13 : 0),
            2.5,
            2.5,
          );
        }
      }
      c.restore();
    }

    this.chunks = chunks;
  }
}
