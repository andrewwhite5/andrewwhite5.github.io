import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {lead, lowest, peakMiss} from "../src/components/storms.js";
import {nT} from "../src/components/svg.js";

const {may, newer, competition, errors} = JSON.parse(readFileSync("src/data/storms.json", "utf8"));
const page = readFileSync("src/index.md", "utf8");
const says = (text) => assert.ok(page.includes(text), `the page should say "${text}"`);
const misses = (storms, digits) => ["first", "second"].map((model) => peakMiss(storms, model).toFixed(digits));

test("the lowest hour, the average peak miss and 2nd place's lead are worked out correctly", () => {
  assert.deepEqual(lowest([{v: 3}, {v: -9}, {v: -2}], "v"), {v: -9});
  assert.equal(peakMiss([{first: 10}, {first: 30}], "first"), 20);
  assert.equal(lead({first: 30, second: 10}), 20, "above zero when 2nd place was closer");
  assert.equal(lead({first: 10, second: 30}), -20, "below zero when 1st place was closer");
});

test("the page gives the right number of storms in each set", () => {
  says(`${competition.length} storms in the competition’s test data`);
  says(`${newer.length} storms from 2021 to October 2026`);
});

test("the page's average misses match the results for both sets", () => {
  const [first, second] = misses(competition, 0), [newFirst, newSecond] = misses(newer, 0);
  says(`1st place missed the peak by ${first} nT on average and 2nd place by ${second} nT`);
  says(`1st place missed by ${newFirst} nT and 2nd place by ${newSecond} nT`);
});

test("each model was closer in half of the competition's storms", () => {
  assert.equal(competition.filter((d) => lead(d) > 0).length, competition.length / 2);
  says("Each was closer in half of them");
});

test("2nd place was closer in all six of the biggest newer storms", () => {
  const big = newer.filter((d) => d.observed <= -200);
  assert.equal(big.length, 6);
  assert.ok(big.every((d) => lead(d) > 0));
  says("2nd place was closer in all six that reached −200 nT or lower");
});

test("the competition's four biggest storms were split evenly", () => {
  const big = competition.filter((d) => d.observed <= -200);
  assert.equal(big.length, 4);
  assert.equal(big.filter((d) => lead(d) > 0).length, 2);
  says("The competition’s four storms that strong were split two and two");
});

test("May 2024 was the biggest of the newer storms, but not of the competition's", () => {
  assert.equal(lowest(newer, "observed").storm, "S20240511");
  assert.ok(lowest(competition, "observed").observed < lowest(newer, "observed").observed);
  says("the biggest of the newer storms");
});

test("the page's detailed peak miss matches the results", () => {
  const [first, second] = misses(newer, 1);
  says(`1st place missed by ${first} nT and 2nd place by ${second} nT`);
});

test("the May 2024 figures match the results", () => {
  const storm = newer.find((d) => d.storm === "S20240511"), peak = lowest(may, "observed");
  assert.equal(storm.observed, peak.observed);
  assert.ok(Math.abs(storm.first - 125) < 1 && Math.abs(storm.second - 55) < 1);
  says("about 125 nT short of the peak and 2nd place about 55 nT short");
  const evening = may.find((d) => d.time === "2024-05-10T21:00Z");
  says(`Dst had reached ${nT(evening.observed)} nT, while 1st place’s forecast was ${nT(evening.first)} and 2nd place’s ${nT(evening.second)}`);
  assert.equal(peak.time, "2024-05-11T02:00Z", "five hours later");
  says(`2nd place was at ${nT(peak.second)} nT and 1st place only ${nT(peak.first)}`);
});

test("the winner leads over all hours and trails in strong storm hours", () => {
  const [first, second] = ["first", "second"].map((id) => errors.find((d) => d.id === id));
  assert.ok(first.all < second.all && first.strong > second.strong);
});
