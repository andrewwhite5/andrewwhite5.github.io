import {test} from "node:test";
import assert from "node:assert/strict";
import {nT} from "../src/components/svg.js";

test("values are rounded to the nearest whole nT, with a real minus sign", () => {
  assert.equal(nT(-138.5), "−139", "halves round away from zero, above or below it");
  assert.equal(nT(138.5), "139");
  assert.equal(nT(-0.2), "0", "no minus on zero");
  assert.equal(nT(12), "12");
});
