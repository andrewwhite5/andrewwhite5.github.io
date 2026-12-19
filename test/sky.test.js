import {test} from "node:test";
import assert from "node:assert/strict";
import {bandBase, bandHeight, wave} from "../src/components/sky.js";

const bands = [0, 1, 2];

test("a quiet aurora sits low in the sky but clear of the treetops", () => {
  for (const treetops of [0.45, 0.53, 0.6, 0.7]) {
    for (const band of bands) {
      const base = bandBase(band, 0, treetops);
      assert.ok(base + wave(0) <= treetops + 1e-9, "never behind the trees");
      assert.ok(base - wave(0) >= treetops - 0.15, "never high in the sky");
    }
  }
});

test("the aurora climbs higher as the storm grows", () => {
  for (const band of bands) {
    const tops = [0, 0.1, 0.25, 0.5, 0.75, 1].map((s) => bandBase(band, s, 0.53) - bandHeight(band, s));
    for (let i = 1; i < tops.length; i++) assert.ok(tops[i] < tops[i - 1], `band ${band}: ${tops}`);
  }
});

test("a full storm fills the sky down to the trees wherever they are", () => {
  for (const treetops of [0.45, 0.53, 0.7]) {
    for (const band of bands) assert.ok(bandBase(band, 1, treetops) > treetops);
  }
});
