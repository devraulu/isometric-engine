import test from "node:test";
import assert from "node:assert/strict";
import { Arcade } from "../src/city/arcade.ts";
import { project, unproject } from "../src/engine/iso.ts";
import { traffic } from "../src/city/traffic.ts";
import { size, blocks, lots } from "../src/city/world.ts";
test("512-square map accepts corners and rejects wrapped neighbors", () => {
  const game = new Arcade();
  assert.equal(size, 512);
  for (const x of [0, 511])
    for (const y of [0, 511]) {
      assert.deepEqual(unproject(...project(x + 0.5, y + 0.5)), [
        x + 0.5,
        y + 0.5,
      ]);
      assert.equal(game.place(x, y, 0), "");
    }
  assert.ok(game.place(512, 0, 0));
  game.tool = "Residential";
  assert.ok(game.place(1, 1, 0));
  assert.ok(game.place(0, 0, 0));
  assert.equal(game.place(511, 510, 2000), "");
  game.tick(10000);
  assert.equal(game.score, 12);
  assert.equal(game.roads, 4);
  assert.equal(lots().length, blocks * blocks * 4);
});
test("first valid road starts ten real minutes, then the round locks and restarts", () => {
  const game = new Arcade();
  game.tool = "Residential";
  assert.ok(game.place(1, 1, 0));
  assert.equal(game.deadline, undefined);
  game.tool = "Road";
  game.place(1, 1, 5000);
  game.tool = "Residential";
  assert.equal(game.place(1, 2, 597000), "");
  assert.ok(game.place(2, 1, 604999));
  assert.equal(game.score, 0);
  assert.equal(game.remaining, 1);
  assert.ok(game.place(2, 1, 605000));
  assert.equal(game.remaining, 0);
  assert.equal(game.score, 12);
  game.reset();
  assert.equal(game.score, 0);
  assert.equal(game.roads, 0);
  assert.equal(game.remaining, 600);
  assert.equal(game.tool, "Road");
  assert.equal(game.deadline, undefined);
});
test("traffic moves both ways and stays inside map edges", () => {
  const out = [];
  for (const i of [0, 51, 102])
    for (const j of [0, 51, 102]) traffic(i, j, 7, 144, out);
  assert.ok(out.every((p) => p.x >= 0 && p.y >= 0 && p.x < size && p.y < size));
  for (const kind of [4, 5])
    for (const reverse of [true, false])
      assert.ok(out.some((p) => p.kind === kind && p.reverse === reverse));
  assert.ok(out.some((p) => p.stopped));
});
test("sites reserve tiles and materials until roads and homes finish", () => {
  const game = new Arcade();
  assert.equal(game.materials, 100);
  assert.equal(game.place(2, 2, 0), "");
  assert.equal(game.materials, 95);
  assert.ok(game.place(2, 2, 0));
  assert.equal(game.materials, 95);
  assert.equal(game.roads, 0);
  game.tool = "Residential";
  assert.ok(game.place(3, 2, 1999));
  assert.equal(game.place(3, 2, 2000), "");
  assert.equal(game.materials, 84);
  assert.equal(game.roads, 1);
  assert.equal(game.building, 1);
  game.tick(9999);
  assert.equal(game.score, 0);
  game.tick(10000);
  assert.equal(game.score, 12);
  assert.equal(game.building, 0);
});
test("depleted stock replenishes and restart clears pending construction", () => {
  const game = new Arcade();
  for (let i = 0; i < 20; i++) assert.equal(game.place(i, 0, 0), "");
  assert.equal(game.materials, 0);
  assert.ok(game.place(20, 0, 2000));
  assert.equal(game.place(20, 0, 3000), "");
  assert.equal(game.materials, 1);
  game.reset();
  game.tick(50000);
  assert.equal(game.materials, 100);
  assert.equal(game.building, 0);
  assert.equal(game.roads, 0);
});
test("architect previews a bend and confirms the entire cost once", () => {
  const a = new Arcade();
  a.choose("Road");
  a.begin(10, 10);
  a.extend(14, 12);
  a.end();
  assert.equal(a.tileCount, 7);
  assert.equal(a.cost, 35);
  assert.equal(a.materials, 100);
  assert.equal(a.deadline, undefined);
  assert.equal(a.confirm(100), "");
  assert.equal(a.architect, false);
  assert.equal(a.materials, 65);
  assert.equal(a.building, 7);
  assert.equal(a.tileCount, 0);
  a.tick(2100);
  assert.equal(a.at(14, 11), "Road");
  a.choose("Residential");
  a.begin(10, 9);
  a.extend(14, 11);
  a.end();
  assert.equal(a.tileCount, 9);
  assert.ok(a.confirm(2100));
  assert.equal(a.architect, true);
  assert.equal(a.tileCount, 9);
  assert.equal(a.building, 0);
  assert.equal(a.materials, 69);
  a.begin(10, 9);
  a.extend(14, 9);
  a.end();
  assert.equal(a.tileCount, 4);
  assert.equal(a.confirm(2100), "");
  assert.equal(a.architect, false);
  a.tick(10100);
  assert.equal(a.homes, 4);
});
test("large house reserves four cells and scores as one building", () => {
  const a = new Arcade();
  a.place(2, 2, 0);
  a.tick(2000);
  a.choose("Residential", true);
  a.begin(3, 2);
  a.end();
  assert.equal(a.tileCount, 4);
  assert.equal(a.cost, 60);
  assert.equal(a.confirm(2000), "");
  assert.equal(a.architect, false);
  assert.equal(a.building, 1);
  a.choose("Road");
  assert.ok(a.place(4, 3, 2001));
  a.tick(10000);
  assert.equal(a.homes, 1);
  assert.equal(a.roads, 1);
  assert.equal(a.score, 48);
  assert.equal(a.at(4, 3), "Residential");
});
test("cancel, switch and deadline leave no partial charges", () => {
  const a = new Arcade();
  a.choose("Road");
  a.begin(0, 0);
  a.extend(0, 5);
  a.end(true);
  assert.equal(a.tileCount, 0);
  a.begin(0, 0);
  a.end();
  a.confirm(0);
  a.choose("Road");
  a.begin(0, 1);
  a.end();
  a.choose("Residential");
  assert.equal(a.tileCount, 0);
  a.tick(3000);
  a.begin(0, 1);
  a.end();
  assert.ok(a.confirm(599999));
  assert.equal(a.building, 0);
});
test("launch and replay start in Pan until a tool is selected", () => {
  const game = new Arcade();
  assert.equal(game.architect, false);
  game.begin(1, 1);
  assert.equal(game.tileCount, 0);
  for (const tool of ["Road", "Residential"]) {
    game.choose(tool);
    assert.equal(game.architect, true);
    game.reset();
    assert.equal(game.architect, false);
  }
});
