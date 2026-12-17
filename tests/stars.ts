import test from "node:test";
import assert from "node:assert/strict";
import { Stars } from "../src/stars.ts";
import { Engine } from "../src/engine/index.ts";
test("a Cartesian scene accepts input and collects a star", () => {
  const game = new Stars();
  const runtime = new Engine(game);
  game.keys.add("ArrowRight");
  runtime.skip(0.9);
  assert.equal(game.stars.length, 7);
  assert.equal(game.x, 130.5);
  assert.equal(game.y, 0);
});
test("cursor zoom preserves world position", () => {
  const runtime = new Engine(new Stars());
  runtime.scale(2, 100, 50);
  assert.equal(runtime.x + 100 / runtime.zoom, 100);
  assert.equal(runtime.y + 50 / runtime.zoom, 50);
});
