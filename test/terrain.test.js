import assert from "node:assert/strict";
import {test} from "node:test";
import {lens, look, moonGround, SUN, sunlight} from "../src/components/terrain.js";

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

test("a hill shades the ground on the side away from the sun, for as far as its height allows", () => {
  const hill = (x, y) => (Math.hypot(x, y) < 40 ? 50 : 0);
  const sun = sunlight(hill), long = 50 / Math.tan((SUN.up * Math.PI) / 180);
  const away = (far) => sun(-Math.sin((SUN.facing * Math.PI) / 180) * far, -Math.cos((SUN.facing * Math.PI) / 180) * far);
  assert.equal(away(100), 0);
  assert.equal(away(long - 20), 0);
  assert.equal(away(long + 80), 1);
  assert.equal(away(-100), 1, "the sunny side stays lit");
});

test("the rover's view isn't stretched: small angles up and across cover the same distance", () => {
  const {row, column} = lens(960, 420, 140), small = 0.01;
  const up = row(0) - row(Math.tan(small)), across = column((small * 180) / Math.PI) - column(0);
  assert.ok(Math.abs(up / across - 1) < 0.001);
});
