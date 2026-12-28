import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {camera, EARTH, fieldLine, inside, moment, SATELLITE, SCENES} from "../src/components/sunstorm.js";
import {pace} from "../src/components/storms.js";

const times = Array.from({length: 201}, (_, i) => i / 200);

test("the page has a line and an explanation for every scene", () => {
  const list = readFileSync("src/[page].md", "utf8").match(/<ol id="sunstormSteps">(.*?)<\/ol>/s)[1];
  assert.equal(list.match(/<li data-line="[^"]+"><strong>/g).length, SCENES);
});

test("on wide and narrow screens, the cloud reaches the satellite before it warns Earth, and Earth before the storm begins", () => {
  for (const shape of [1.3, 2.7]) {
    const during = (scene) => Array.from({length: 120}, (_, i) => moment(scene, i / 10, shape));
    assert.ok(during(0).every((d) => d.front < SATELLITE && !d.signal && !d.storm));
    assert.ok(during(0).slice(0, 10).every((d) => d.front === 1), "starts with a second of quiet Sun");
    assert.ok(during(1).some((d) => d.signal) && during(1).every((d) => !d.signal || d.front > SATELLITE));
    assert.ok(during(1).every((d) => !d.storm));
    const field = during(2);
    assert.ok(field[0].storm === 0 && field.at(-1).storm === 1);
    assert.ok(field.every((d) => (!d.storm && !d.trapped) || d.front > EARTH - 1));
    assert.ok(during(3).every((d) => d.storm === 1 && d.trapped) && during(3).at(-1).aurora === 1);
    assert.ok(camera(3, shape).tall < camera(2, shape).tall, "the last scene is a closer look at Earth");
  }
});

test("field lines start and end on Earth, and a storm squeezes the day side and stretches the night side", () => {
  for (const side of [-1, 1]) for (const storm of [0, 1]) {
    const line = fieldLine(4, side, storm);
    assert.ok(Math.abs(line[0][1] + line.at(-1)[1]) < 1e-9, "the same above and below");
    assert.ok(Math.hypot(...line[0]) <= 1.35, "starts at Earth");
  }
  const reach = (side, storm) => Math.max(...fieldLine(4, side, storm).map(([x]) => Math.abs(x)));
  assert.ok(reach(-1, 1) < reach(-1, 0));
  assert.ok(reach(1, 1) > reach(1, 0));
});

test("the replay covers every hour in order, and slows down while the storm is strong", () => {
  const {may} = JSON.parse(readFileSync("src/data/storms.json", "utf8"));
  const at = pace(may), hours = times.map(at);
  assert.equal(at(0), 0);
  assert.equal(at(1), may.length - 1);
  for (let i = 1; i < hours.length; i++) assert.ok(hours[i] > hours[i - 1]);
  const strong = hours.filter((h) => may[Math.round(h)].observed <= -200).length / hours.length;
  assert.ok(strong > 0.4, `${strong} of the replay is on the strong hours`);
});

test("particles that get in go over a pole to the night side first, then circle Earth westward or come down as aurora", () => {
  const shape = {nose: 2.5, tail: 4}, bit = {pole: -1, size: 3, speed: 1};
  const path = (ring) => Array.from({length: 120}, (_, i) => inside({...bit, ring}, i / 10, shape));
  for (const ring of [true, false]) {
    const at = path(ring);
    assert.ok(at[0].x < -2, "starts on the Sun's side");
    assert.ok(Math.max(...at.map((d) => d.x)) > 3.5, "reaches the night side");
    assert.ok(Math.min(...at.slice(0, 20).map((d) => Math.hypot(d.x, d.y))) > 1, "never crosses Earth on the way");
  }
  const circling = path(true).slice(40);
  for (let i = 1; i < circling.length; i++) if (circling[i].front && circling[i - 1].front) assert.ok(circling[i].x < circling[i - 1].x, "westward is leftward on the near side");
  assert.ok(circling.some((d) => d.front) && circling.some((d) => !d.front), "goes all the way around");
  const landing = path(false).filter((d) => d.x > 0 && Math.hypot(d.x, d.y) < 1.15);
  assert.ok(landing.length && landing.every((d) => d.y < -0.6), "comes down near the pole, on the night side");
});
