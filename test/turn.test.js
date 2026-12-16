import {test} from "node:test";
import assert from "node:assert/strict";
import {showing, tiltTo} from "../src/components/turn.js";

test("the globe tilts all the way to either pole, and no further", () => {
  assert.equal(tiltTo(90), 90, "North Pole facing you");
  assert.equal(tiltTo(-90), -90, "South Pole facing you");
  assert.equal(tiltTo(-40), -40);
  assert.equal(tiltTo(130), 90);
  assert.equal(tiltTo(-130), -90);
});

test("the label shows on the near side of the globe and hides on the far side", () => {
  assert.equal(showing(1), 1, "facing you");
  assert.equal(showing(0.2), 1, "on the visible edge");
  assert.equal(showing(0), 0, "past the edge");
  assert.equal(showing(-1), 0, "behind the globe");
  assert.ok(showing(0.1) > 0 && showing(0.1) < 1, "fades between");
});
