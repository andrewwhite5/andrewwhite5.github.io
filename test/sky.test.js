import {test} from "node:test";
import assert from "node:assert/strict";
import {bandBase, WAVE} from "../src/components/sky.js";

const bands = [0, 1, 2];

test("a quiet aurora stays above the treetops, even at the bottom of its wave", () => {
  for (const treetops of [0.45, 0.53, 0.6, 0.7]) {
    for (const band of bands) assert.ok(bandBase(band, 0, treetops) + WAVE <= treetops + 1e-9);
  }
});

test("a full storm reaches down behind the trees wherever they are", () => {
  for (const band of bands) {
    assert.ok(bandBase(band, 1, 0.53) > 0.7);
    assert.equal(bandBase(band, 1, 0.53), bandBase(band, 1, 0.7));
  }
});

test("the aurora moves down steadily as the storm grows", () => {
  for (const band of bands) {
    const bases = [0, 0.25, 0.5, 0.75, 1].map((s) => bandBase(band, s, 0.53));
    assert.deepEqual(bases, [...bases].sort((a, b) => a - b));
  }
});
