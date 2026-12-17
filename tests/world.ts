import test from "node:test";
import assert from "node:assert/strict";
import { depth, project } from "../src/engine/iso.ts";
import { lots, grow } from "../src/city/world.ts";
import { City } from "../src/city/game.ts";
import { Engine, Clock } from "../src/engine/index.ts";
test("128 pixel diamond with 2:1 ground projection", () => {
  assert.deepEqual(project(1, 0), [64, 32]);
  assert.deepEqual(project(0, 1), [-64, 32]);
});
test("speed and pause leave animation independent", () => {
  const c = new Clock();
  c.speed = 4;
  c.advance(0.5);
  c.paused = true;
  c.advance(1);
  assert.equal(c.simulation, 2);
  assert.equal(c.animation, 1.5);
});
test("pedestrian crosses both sides of a tall square building", () => {
  const tower = { x: 4, y: 4, r: 1, levels: 8, kind: 1 };
  for (const sign of [-1, 1]) {
    for (const [x, y] of [
      [1.1, -0.9],
      [-0.9, 1.1],
    ]) {
      const walker = {
        x: 4 + sign * x,
        y: 4 + sign * y,
        r: 0.1,
        kind: 4,
        levels: 0,
      };
      assert.equal(Math.sign(depth(walker, tower)), sign);
    }
  }
});
test("growth respects zone caps and parks", () => {
  const city = lots();
  for (let i = 0; i < city.length * 8; i++) grow(city, i);
  for (const p of city) assert.equal(p.levels, [8, 8, 3, 0][p.kind]);
});
test("renderer reuses cached terrain and sprites across frames", () => {
  let created = 0,
    draws = 0,
    frame;
  const pen = new Proxy(
    {
      drawImage() {
        draws++;
      },
    },
    { get: (o, k) => o[k] ?? (() => {}) },
  );
  const canvas = { getContext: () => pen };
  Object.assign(globalThis, {
    innerWidth: 900,
    innerHeight: 600,
    devicePixelRatio: 1,
    document: {
      createElement() {
        created++;
        return { ...canvas };
      },
    },
    requestAnimationFrame(fn) {
      frame = fn;
      return 1;
    },
    cancelAnimationFrame() {},
  });
  const engine = new Engine(new City());
  const stop = engine.start(canvas, () => {});
  const now = performance.now();
  frame(now);
  const initial = created;
  assert.ok(draws > 0 && initial > 1);
  frame(now + 16);
  assert.equal(created, initial);
  engine.clock.paused = true;
  const prior = structuredClone(engine.scene.city);
  for (const name of ["Alpine", "Desert", "Temperate"]) {
    const old = created;
    engine.scene.biome = name;
    frame(now + 32);
    assert.ok(created > old);
    const fresh = created;
    frame(now + 32);
    assert.equal(created, fresh);
  }
  assert.deepEqual(engine.scene.city, prior);
  stop();
});
test("paused jumps respect growth changes and restart repeats the scenario", () => {
  const e = new Engine(new City());
  e.clock.paused = true;
  e.scene.biome = "Desert";
  e.scene.growthRate = 0;
  e.skip(300);
  assert.deepEqual(e.scene.city, lots());
  e.scene.growthRate = 5;
  e.skip(60);
  const reference = new Engine(new City());
  reference.skip(300);
  assert.deepEqual(e.scene.city, reference.scene.city);
  assert.equal(e.clock.animation, 0);
  assert.equal(e.clock.simulation, 360);
  e.reset();
  assert.equal(e.clock.simulation, 0);
  assert.deepEqual(e.scene.city, lots());
  assert.equal(e.scene.biome, "Desert");
  assert.equal(e.clock.paused, true);
  e.skip(60);
  assert.deepEqual(e.scene.city, reference.scene.city);
});
