import assert from "node:assert/strict";
import {test} from "node:test";
import {sunOver} from "../src/components/sun.js";

const near = (value, expected, within, what) =>
  assert.ok(Math.abs(value - expected) <= within, `${what}: ${value}, expected ${expected} within ${within}`);
const at = (time) => sunOver(Date.parse(time));

test("the sun is over the equator at the equinox", () => near(at("2026-03-20T14:46Z").lat, 0, 0.05, "latitude"));

test("the sun is over the tropics at the solstices", () => {
  near(at("2026-06-21T12:00Z").lat, 23.44, 0.05, "June latitude");
  near(at("2026-12-21T20:50Z").lat, -23.44, 0.05, "December latitude");
});

// Sundials run about 16 minutes fast in early November and 14 slow in mid February. Four minutes is one degree.
test("noon follows the sundial, not the clock", () => {
  near(at("2026-11-03T12:00Z").lon, -4.1, 0.2, "November longitude");
  near(at("2026-02-11T12:00Z").lon, 3.55, 0.2, "February longitude");
});

test("the sun moves 15 degrees west an hour, and longitude stays within 180", () => {
  const start = Date.parse("2026-12-16T00:00Z");
  for (let hour = 0; hour < 48; hour++) {
    const a = sunOver(start + hour * 36e5).lon, b = sunOver(start + (hour + 1) * 36e5).lon;
    assert.ok(a >= -180 && a <= 180, `hour ${hour}: ${a}`);
    near((a - b + 360) % 360, 15, 0.05, `hour ${hour}`);
  }
});
