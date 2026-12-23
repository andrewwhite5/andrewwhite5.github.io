import assert from "node:assert/strict";
import {test} from "node:test";
import {MOON, labelSpot, moonView} from "../src/components/moon.js";

// Where a point in the scene appears to a camera, as slopes from its line of sight, and how far ahead it is.
function seen(point, camera, yaw, pitch) {
  const [x, y, z] = point.map((v, i) => v - camera[i]);
  const x1 = x * Math.cos(yaw) - z * Math.sin(yaw), z1 = x * Math.sin(yaw) + z * Math.cos(yaw);
  const y2 = y * Math.cos(pitch) + z1 * Math.sin(pitch), z2 = -y * Math.sin(pitch) + z1 * Math.cos(pitch);
  return {side: x1 / -z2, down: y2 / z2, ahead: -z2};
}
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} should be ${b}`);

for (const [name, layout] of [["desktop", {far: 4, side: 0.27, down: -0.21}], ["phone", {far: 7.1, side: 0.13, down: -0.12}]]) {
  const {moon, close, yaw, pitch} = moonView(layout);

  test(`${name}: the Moon starts in the background, at the chosen spot`, () => {
    const view = seen(moon, [0, 0, layout.far], 0, 0);
    near(view.side, layout.side);
    near(view.down, layout.down);
    assert.ok(view.ahead > layout.far);
  });

  test(`${name}: after the swing the Moon is centered, as large as Earth was, with Earth in its old spot`, () => {
    // The camera's own backward direction, from its yaw and pitch.
    const back = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const camera = moon.map((v, i) => v + close * back[i]);
    const front = seen(moon, camera, yaw, pitch), behind = seen([0, 0, 0], camera, yaw, pitch);
    near(front.side, 0);
    near(front.down, 0);
    near(MOON / front.ahead, 1 / layout.far);
    near(behind.side, layout.side);
    near(behind.down, layout.down);
    assert.ok(behind.ahead > front.ahead);
  });
}

test("the label's dot sits low on the left when there's room", () => {
  assert.deepEqual(labelSpot(200, 283), {x: -0.36, y: -0.36, above: false});
});

test("on a phone the dot moves in, so the label stays on the Moon", () => {
  const {x, above} = labelSpot(230, 164);
  assert.equal(above, false);
  assert.ok(x < 0 && x > -0.36);
  assert.ok(-x * 164 + 230 / 2 < 164);
});

test("a label wider than the Moon goes above it", () => {
  assert.equal(labelSpot(230, 80).above, true);
});
