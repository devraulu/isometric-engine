import { type Scene, type Frame, type View, Cache } from "../engine/index.ts";
import { project, unproject, depth } from "../engine/iso.ts";
import { size, type Item } from "./world.ts";
import { sprite, variant } from "./art.ts";
import { biomes, type Biome } from "./biomes.ts";

export type Tool = "Road" | "Residential";
export const supply = { initial: 100, perSecond: 2 };
export const builds = {
  Road: { cost: 5, seconds: 2 },
  Residential: { cost: 15, seconds: 8 },
};
type Site = { tool: Tool; finish: number };
const neighbors = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const inside = (x: number, y: number) =>
  Number.isInteger(x) &&
  Number.isInteger(y) &&
  x >= 0 &&
  y >= 0 &&
  x < size &&
  y < size;
export class Arcade implements Scene {
  initialView = { x: 0, y: size * 32, zoom: 0.95 };
  biome: Biome = "Temperate";
  get background() {
    return biomes[this.biome].sky;
  }
  tool: Tool = "Road";
  hover?: number[];
  large = false;
  private roots = new Map<number, number>();
  get tileCount() {
    return this.plan.size * (this.large ? 4 : 1);
  }
  private covers(k: number, keys: Set<number>) {
    return (
      keys.has(k) ||
      (this.large &&
        (keys.has(k - size) ||
          (k % size !== 0 && (keys.has(k - 1) || keys.has(k - size - 1)))))
    );
  }
  architect = false;
  plan = new Set<number>();
  private drag?: {
    x: number;
    y: number;
    original: Set<number>;
    remove: boolean;
  };
  get cost() {
    return this.tileCount * builds[this.tool].cost;
  }
  clearPlan() {
    this.plan.clear();
    this.drag = undefined;
  }
  choose(tool: Tool, large = false) {
    if (this.tool !== tool || this.large !== large) this.clearPlan();
    this.large = large && tool === "Residential";
    this.tool = tool;
    this.architect = true;
  }
  begin(x: number, y: number) {
    if (!this.architect || !inside(x, y) || !this.remaining) return;
    const key = x * size + y;
    const anchor = this.large
      ? [key, key - 1, key - size, key - size - 1].find(
          (k) => this.plan.has(k) && Math.abs((k % size) - y) <= 1,
        )
      : undefined;
    if (anchor !== undefined) {
      this.plan.delete(anchor);
      return;
    }
    this.drag = {
      x,
      y,
      original: new Set(this.plan),
      remove: this.plan.has(key),
    };
    this.extend(x, y);
  }
  extend(x: number, y: number) {
    const d = this.drag;
    if (!d || !inside(x, y)) return;
    const next = new Set(d.original);
    const mark = (i: number, j: number) => {
      const k = i * size + j;
      if (d.remove) next.delete(k);
      else if (!this.locationError(i, j)) next.add(k);
    };
    const dx = Math.sign(x - d.x),
      dy = Math.sign(y - d.y);
    if (this.large) {
      if (d.remove) next.delete(d.x * size + d.y);
      else if (!this.locationError(x, y)) {
        const k = x * size + y;
        if (![0, 1, size, size + 1].some((o) => this.covers(k + o, next)))
          next.add(k);
      }
    } else if (this.tool === "Road") {
      // Follow the longer axis first and turn once.
      let i = d.x,
        j = d.y;
      let stopped = false;
      const visit = () => {
        if (!d.remove && this.locationError(i, j) && this.at(i, j) !== "Road")
          stopped = true;
        if (!stopped) mark(i, j);
      };
      visit();
      const horizontal = () => {
        while (i !== x) {
          i += dx;
          visit();
        }
      };
      const vertical = () => {
        while (j !== y) {
          j += dy;
          visit();
        }
      };
      if (Math.abs(x - i) >= Math.abs(y - j)) {
        horizontal();
        vertical();
      } else {
        vertical();
        horizontal();
      }
    } else {
      for (let i = Math.min(d.x, x); i <= Math.max(d.x, x); i++)
        for (let j = Math.min(d.y, y); j <= Math.max(d.y, y); j++) mark(i, j);
    }
    this.plan = next;
  }
  end(cancel = false) {
    if (cancel && this.drag) this.plan = this.drag.original;
    this.drag = undefined;
  }
  get planError() {
    if (!this.plan.size) return "Select tiles";
    if (!this.remaining) return "Time’s up";
    if (
      this.deadline !== undefined &&
      this.now + builds[this.tool].seconds * 1000 > this.deadline
    )
      return "Not enough time to finish";
    if (this.cost > this.materials)
      return "Need " + (this.cost - this.materials) + " more materials";
    return "";
  }
  confirm(now = performance.now()) {
    this.tick(now);
    if (this.planError) return this.planError;
    const reserved = new Set<number>();
    for (const k of this.plan) {
      if (this.large)
        for (const offset of [0, 1, size, size + 1]) {
          if (reserved.has(k + offset)) return "Overlapping homes";
          reserved.add(k + offset);
        }
      const reason = this.reason(Math.floor(k / size), k % size);
      if (reason) return reason;
    }
    for (const k of this.plan) this.startSite(k);
    this.clearPlan();
    this.architect = false;
    this.hover = undefined;
    return "";
  }
  private tiles = new Map<number, Tool>();
  private cache = new Cache<HTMLCanvasElement>();
  private sites = new Map<number, Site>();
  private now = 0;
  private spent = 0;
  get building() {
    let count = 0;
    for (const key of this.sites.keys())
      if ((this.roots.get(key) ?? key) === key) count++;
    return count;
  }
  get materials() {
    const elapsed =
      this.deadline === undefined ? 0 : this.now - (this.deadline - 600000);
    return (
      supply.initial +
      Math.floor(elapsed / 1000) * supply.perSecond -
      this.spent
    );
  }
  private residentialTiles = 0;
  homes = 0;
  get roads() {
    return this.tiles.size - this.residentialTiles;
  }
  get score() {
    return this.residentialTiles * 12;
  }
  deadline?: number;
  remaining = 600;
  update() {
    this.tick(performance.now());
  }
  tick(now: number) {
    if (this.deadline === undefined) {
      this.now = now;
      return;
    }
    this.now = Math.min(this.deadline, Math.max(this.now, now));
    this.remaining = Math.ceil((this.deadline - this.now) / 1000);
    for (const [key, site] of this.sites) {
      if (site.finish > this.now) continue;
      this.tiles.set(key, site.tool);
      if (site.tool === "Residential") {
        this.residentialTiles++;
        if ((this.roots.get(key) ?? key) === key) this.homes++;
      }
      this.sites.delete(key);
    }
  }
  reset() {
    this.clearPlan();
    this.architect = false;
    this.tiles.clear();
    this.sites.clear();
    this.now = this.spent = 0;
    this.large = false;
    this.roots.clear();
    this.residentialTiles = 0;
    this.homes = 0;
    this.deadline = undefined;
    this.remaining = 600;
    this.tool = "Road";
    this.hover = undefined;
  }
  at(x: number, y: number) {
    return inside(x, y) ? this.tiles.get(x * size + y) : undefined;
  }
  locationError(x: number, y: number) {
    if (!this.large) return this.singleError(x, y);
    let access = false;
    for (let i = x; i <= x + 1; i++)
      for (let j = y; j <= y + 1; j++) {
        const error = this.singleError(i, j, true);
        if (error) return error;
        if (neighbors.some(([dx, dy]) => this.at(i + dx, j + dy) === "Road"))
          access = true;
      }
    return access ? "" : "Build beside a completed road";
  }
  private singleError(x: number, y: number, ignoreRoad = false) {
    if (!this.remaining) return "Time’s up";
    if (!inside(x, y)) return "Outside the map";
    if (this.sites.has(x * size + y)) return "Already under construction";
    if (this.at(x, y)) return "Tile occupied";
    if (
      !ignoreRoad &&
      this.tool === "Residential" &&
      !neighbors.some(([dx, dy]) => this.at(x + dx, y + dy) === "Road")
    )
      return "Build beside a completed road";
    return "";
  }
  reason(x: number, y: number) {
    const error = this.locationError(x, y);
    if (error) return error;
    const { cost, seconds } = builds[this.tool];
    if (
      this.deadline !== undefined &&
      this.now + seconds * 1000 > this.deadline
    )
      return "Not enough time to finish";
    if (this.materials < cost * (this.large ? 4 : 1))
      return "Waiting for materials";
    return "";
  }
  place(x: number, y: number, now = performance.now()) {
    this.tick(now);
    const reason = this.reason(x, y);
    if (reason) return reason;
    this.startSite(x * size + y);
    return "";
  }
  private startSite(key: number) {
    this.deadline ??= this.now + 600000;
    const { cost, seconds } = builds[this.tool];
    for (const offset of this.large ? [0, 1, size, size + 1] : [0]) {
      if (this.large) this.roots.set(key + offset, key);
      this.spent += cost;
      this.sites.set(key + offset, {
        tool: this.tool,
        finish: this.now + seconds * 1000,
      });
    }
  }
  constrain(view: View) {
    const [x, y] = unproject(view.x, view.y);
    const clamp = (n: number) => Math.max(0.5, Math.min(size - 0.5, n));
    [view.x, view.y] = project(clamp(x), clamp(y));
  }
  draw({ c, bounds, visible }: Frame) {
    const [cx, cy] = unproject(
      (bounds.left + bounds.right) / 2,
      (bounds.top + bounds.bottom) / 2,
    );
    const span =
      (bounds.right - bounds.left) / 256 +
      (bounds.bottom - bounds.top) / 128 +
      4;
    const houses: Item[] = [];
    const terrain = biomes[this.biome];
    for (
      let x = Math.max(0, Math.floor(cx - span));
      x < Math.min(size, cx + span);
      x++
    )
      for (
        let y = Math.max(0, Math.floor(cy - span));
        y < Math.min(size, cy + span);
        y++
      ) {
        const [px, py] = project(x + 0.5, y + 0.5);
        if (!visible(px, py - 32, 125, 180)) continue;
        const type = this.at(x, y);
        c.save();
        c.translate(px, py);
        c.transform(1, 0.5, -1, 0.5, 0, 0);
        c.fillStyle = terrain.park;
        c.fillRect(-33, -33, 66, 66);
        c.fillStyle =
          (x * 17 + y * 13 + x * y) % 7 < 3 ? "#ffffff13" : "#00000006";
        c.fillRect(-31, -31, 62, 62);
        c.strokeStyle = "#35534838";
        if(this.architect)c.strokeRect(-32, -32, 64, 64);
        const site = this.sites.get(x * size + y);
        if (site) {
          c.fillStyle = "#b6956c";
          c.fillRect(-29, -29, 58, 58);
          c.fillStyle = site.tool === "Road" ? "#59616b" : "#d3c8af";
          c.fillRect(-21, -21, 42, 42);
          for (let i = -24; i < 25; i += 8) {
            c.fillStyle = i % 16 ? "#ffc24f" : "#323b42";
            c.fillRect(i, -28, 8, 5);
            c.fillRect(i, 23, 8, 5);
          }
        } else if (!type) {
          const seed = ((x * 73856093) ^ (y * 19349663)) >>> 0;
          if (seed % 11 === 0)
            houses.push({
              x: x + 0.5,
              y: y + 0.5,
              r: 0.47,
              kind: 6,
              levels: 0,
            });
        } else if (type === "Road") {
          c.fillStyle = terrain.road;
          c.fillRect(-20, -20, 40, 40);
          for (const [dx, dy] of neighbors) {
            if (this.at(x + dx, y + dy) !== "Road") continue;
            c.save();
            c.rotate(Math.atan2(dy, dx));
            c.fillStyle = terrain.road;
            c.fillRect(18, -20, 15, 40);
            c.fillStyle = "#fce7a2";
            c.fillRect(19, -1, 10, 2);
            c.restore();
          }
        } else if (type === "Residential" && this.roots.has(x * size + y)) {
          if (this.roots.get(x * size + y) === x * size + y)
            houses.push({ x: x + 1, y: y + 1, r: 0.94, kind: 0, levels: 4 });
        } else if (type === "Residential")
          houses.push({
            x: x + 0.5,
            y: y + 0.5,
            r: 0.47,
            kind: 0,
            levels: 2 + ((x * 17 + y * 7) % 4),
          });
        if (this.architect && this.remaining) {
          const blocked =
            !!this.locationError(x, y) ||
            (this.large &&
              [0, 1, size, size + 1].some((o) =>
                this.covers(x * size + y + o, this.plan),
              ));
          const selected = this.covers(x * size + y, this.plan);
          c.fillStyle = selected
            ? "#1477e6bd"
            : blocked
              ? "#30253850"
              : "#38f0ae36";
          c.fillRect(-32, -32, 64, 64);
          if (blocked && !selected) {
            const stripes = this.cache.get("stripes", () => {
              const img = document.createElement("canvas");
              img.width = img.height = 64;
              const pen = img.getContext("2d")!;
              pen.strokeStyle = "#ffdfba99";
              pen.lineWidth = 3;
              for (let i = -64; i < 64; i += 16) {
                pen.beginPath();
                pen.moveTo(i, 0);
                pen.lineTo(i + 32, 64);
                pen.stroke();
              }
              return img;
            });
            c.drawImage(stripes, -32, -32);
          } else {
            c.strokeStyle = selected ? "#dbf5ff" : "#13856b80";
            c.lineWidth = selected ? 3 : 1;
            c.strokeRect(-31, -31, 62, 62);
          }
        }
        if (
          this.architect &&
          this.hover?.[0] === x &&
          this.hover[1] === y &&
          this.remaining
        ) {
          c.fillStyle = this.locationError(x, y) ? "#ff4c5080" : "#e3ffbc55";
          c.fillRect(-32, -32, 64, 64);
          c.strokeStyle = "white";
          c.lineWidth = 2;
          if(this.architect)c.strokeRect(-32, -32, 64, 64);
        }
        c.restore();
      }
    for (const p of houses.sort(depth)) {
      const [x, y] = project(p.x, p.y);
      const img = this.cache.get(
        this.biome + "-" + p.kind + "-" + variant(p) + "-" + p.levels,
        () => sprite(p, this.biome),
      );
      const scale = p.r > 0.5 ? 2 : 1;
      const h = img.height * 0.28 * scale;
      c.globalAlpha = this.architect ? 0.65 : 1;
      c.drawImage(
        img,
        x - 60.48 * scale,
        y + 31.36 * scale - h,
        120.96 * scale,
        h,
      );
      c.globalAlpha = 1;
    }
    for (const [key, site] of this.sites) {
      const root = this.roots.get(key);
      if (root !== undefined && root !== key) continue;
      const offset = root === undefined ? 0.5 : 1;
      const [x, y] = project(
        Math.floor(key / size) + offset,
        (key % size) + offset,
      );
      if (!visible(x, y, 65, 65)) continue;
      const left = (site.finish - this.now) / 1000;
      c.fillStyle = "#152639";
      c.fillRect(x - 34, y - 18, 68, 26);
      c.fillStyle = "#ffc24f";
      c.fillRect(x - 31, y, 62 * (1 - left / builds[site.tool].seconds), 5);
      c.fillStyle = "white";
      c.textAlign = "center";
      c.font = "bold 11px system-ui";
      c.fillText(
        (site.tool === "Road" ? "Road" : "Home") + " " + Math.ceil(left) + "s",
        x,
        y - 4,
      );
    }
  }
}
