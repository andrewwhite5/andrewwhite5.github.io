import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {lowest, peakMiss} from "../src/components/storms.js";

const storms = JSON.parse(readFileSync("src/data/storms.json", "utf8"));
const page = readFileSync("src/index.md", "utf8");
const big = storms.peaks.filter((d) => d.observed <= -200);
const rest = storms.peaks.filter((d) => d.observed > -200);
const says = (text) => assert.ok(page.includes(text), `the page should say "${text}"`);

test("the lowest hour and the average peak miss are worked out correctly", () => {
  assert.deepEqual(lowest([{v: 3}, {v: -9}, {v: -2}], "v"), {v: -9});
  assert.equal(peakMiss([{first: 10}, {first: 30}], "first"), 20);
});

test("the results cover 27 storms, six of them at -200 nT or lower", () => {
  assert.equal(big.length, 6);
  assert.equal(rest.length, 21);
});

test("the page's split between the biggest storms and the rest matches the results", () => {
  says(`by ${peakMiss(big, "first").toFixed(0)} nT on average, against ${peakMiss(big, "second").toFixed(0)} nT for 2nd place`);
  says(`at ${peakMiss(rest, "first").toFixed(0)} and ${peakMiss(rest, "second").toFixed(0)} nT`);
});

test("the winner was further from the peak in each of the six biggest storms", () => {
  assert.ok(big.every((d) => d.first > d.second));
});

test("the page's overall peak miss matches the results", () => {
  says(`by ${peakMiss(storms.peaks, "first").toFixed(1)} nT and 2nd place by ${peakMiss(storms.peaks, "second").toFixed(1)} nT`);
});

test("the May 2024 figures match the results", () => {
  const may = storms.peaks.find((d) => d.storm === "S20240511");
  assert.equal(may.observed, lowest(storms.may, "observed").observed);
  assert.ok(Math.abs(may.first - 125) < 1 && Math.abs(may.second - 55) < 1);
  says("about 125 nT short of the peak, and 2nd place about 55 nT short");
});

test("the October 2024 figures match the chart", () => {
  const hours = (a, b) => (new Date(a.time) - new Date(b.time)) / 3.6e6;
  const [observed, first, second] = ["observed", "first", "second"].map((key) => lowest(storms.october, key));
  assert.equal(Math.round(second.second - observed.observed), 12);
  assert.equal(Math.round(first.first - observed.observed), 46);
  assert.equal(hours(second, observed), 5);
  assert.equal(hours(first, observed), 2);
});

test("the winner leads over all hours and trails in strong storm hours", () => {
  const [first, second] = ["first", "second"].map((id) => storms.errors.find((d) => d.id === id));
  assert.ok(first.all < second.all && first.strong > second.strong);
});
