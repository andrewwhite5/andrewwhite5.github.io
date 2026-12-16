import assert from "node:assert/strict";
import {test} from "node:test";
import {auroraEdge, level, strength} from "../src/components/dst.js";

test("storm levels change exactly at -30, -50 and -100 nT", () => {
  const cases = [[12, "quiet"], [-29, "quiet"], [-30, "weak storm"], [-49, "weak storm"], [-50, "moderate storm"],
    [-99, "moderate storm"], [-100, "intense storm"], [-406, "intense storm"]];
  for (const [dst, name] of cases) assert.equal(level(dst), name, `${dst} nT`);
});

test("storm strength stays between 0 and 1, and is 0 without a reading", () => {
  for (const [dst, expected] of [[null, 0], [undefined, 0], [25, 0], [0, 0], [-200, 0.5], [-400, 1], [-900, 1]]) {
    assert.equal(Math.abs(strength(dst)), expected, `${dst} nT`);
  }
});

test("the quiet aurora sits at 63 degrees magnetic latitude", () => {
  assert.equal(auroraEdge(0), 63);
  assert.equal(auroraEdge(30), 63);
});

test("from -50 nT down, the aurora's edge follows Yokoyama et al. (1998)", () => {
  for (const dst of [-50, -100, -250, -406]) {
    const back = 60 - 3400 * Math.cos((auroraEdge(dst) * Math.PI) / 180) ** 6;
    assert.ok(Math.abs(back - dst) < 1e-6, `${dst} nT came back as ${back}`);
  }
});

test("a deeper storm never moves the aurora back toward the pole", () => {
  for (let dst = 0; dst > -500; dst--) assert.ok(auroraEdge(dst - 1) <= auroraEdge(dst), `${dst} nT`);
});
