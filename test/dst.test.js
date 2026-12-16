import assert from "node:assert/strict";
import {test} from "node:test";
import {auroraEdge, edgeAt, level, nightShift, strength} from "../src/components/dst.js";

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

// Circle fits to DMSP satellite boundaries by local time (Gussenhoven et al. 1983), for Kp 2, 4 and 6.
test("the shift toward midnight matches satellite measurements", () => {
  for (const [midnightEdge, shift] of [[63.4, 2.4], [59.5, 3.1], [55.5, 3.8]]) {
    assert.ok(Math.abs(nightShift(midnightEdge) - shift) < 0.15, `${midnightEdge}: ${nightShift(midnightEdge)}`);
  }
});

// Satellite images show about 4 degrees at most (Wagner and Neuhauser 2018), so storms never go past that.
test("the shift never exceeds the 4 degrees measured", () => {
  for (let dst = 0; dst > -900; dst -= 10) assert.ok(nightShift(auroraEdge(dst)) <= 4, `${dst} nT`);
});

test("the ring reaches its usual latitude only at midnight, and sits nearer the pole at other hours", () => {
  const edge = auroraEdge(-100), shift = nightShift(edge);
  assert.equal(edgeAt(edge, 1), edge, "midnight");
  assert.equal(edgeAt(edge, 0), edge + shift, "dawn and dusk");
  assert.equal(edgeAt(edge, -1), edge + 2 * shift, "noon");
});
