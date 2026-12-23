import assert from "node:assert/strict";
import {test} from "node:test";
import {look, moonGround} from "../src/components/terrain.js";

const highest = (height, x, y, facing) => Math.max(...look(height, x, y, facing).map((spot) => spot.slope));

test("a hill shows up in the direction it stands, and nowhere else", () => {
  const hill = (x, y) => 80 * Math.exp(-((x - 0) ** 2 + (y - 500) ** 2) / 100 ** 2); // 500 m north of the center
  const [north, east, south, west] = [0, 90, 180, 270].map((facing) => highest(hill, 0, 0, facing));
  assert.ok(north > 0.1, "north rises well above eye level");
  for (const flat of [east, south, west]) assert.ok(flat < 0.001, "flat ground stays below the horizon");
  assert.ok(highest(hill, -500, 500, 90) > 0.1, "from the west, the same hill is to the east");
});

test("ground hidden behind a ridge isn't seen", () => {
  const ridge = (x, y) => (Math.abs(y - 200) < 20 ? 50 : 0);
  assert.ok(look(ridge, 0, 0, 0).every((spot) => spot.far < 230));
  assert.ok(look(ridge, 0, 0, 180).some((spot) => spot.far > 1000));
});

test("the made-up ground is the same on every visit, and isn't flat", () => {
  const a = moonGround(), b = moonGround();
  const spots = [[0, 0], [300, -420], [-800, 610]];
  for (const [x, y] of spots) assert.equal(a(x, y), b(x, y));
  assert.equal(new Set(spots.map(([x, y]) => a(x, y))).size, spots.length);
});
