import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {lead, lowest, peakMiss} from "../src/components/storms.js";
import {SCALE, VERSIONS} from "../src/components/gapChart.js";
import {nT} from "../src/components/svg.js";

const {may, newer, competition, errors, rule} = JSON.parse(readFileSync("src/data/storms.json", "utf8"));
const version = (id) => rule.find((d) => d.id === id);
const page = readFileSync("src/[page].md", "utf8");
const says = (text) => assert.ok(page.includes(text), `the page should say "${text}"`);
const average = (storms, model) => nT(peakMiss(storms, model));
const big = (storms) => storms.filter((d) => d.observed <= -200);
const words = ["none", "one", "two", "three", "four", "five", "six"];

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

test("the competition's storms: about even, each closer in half, the four biggest split two and two", () => {
  says(`1st place missed the peak by ${average(competition, "first")} nT on average and 2nd place by ${average(competition, "second")} nT`);
  assert.equal(competition.filter((d) => lead(d) > 0).length, competition.length / 2);
  says("Each was closer in half of them");
  assert.equal(big(competition).length, 4);
  assert.equal(big(competition).filter((d) => lead(d) > 0).length, 2);
  says(`In the competition’s four storms that strong, each was closer in two, and 1st place did better on average: ${average(big(competition), "first")} nT against ${average(big(competition), "second")}`);
});

test("the newer storms: the averages, and how unsure the gap is", () => {
  says(`2nd place missed by ${average(newer, "second")} nT on average and 1st place by ${average(newer, "first")}`);
  const {first, second, low, high} = version("satellites");
  assert.ok(Math.abs(first - peakMiss(newer, "first")) < 0.1 && Math.abs(second - peakMiss(newer, "second")) < 0.1);
  assert.ok(low < 0 && high > 0, "the range includes zero");
  says(`anywhere from ${nT(low)} to ${nT(high)} nT`);
});

test("the six biggest newer storms", () => {
  const six = big(newer);
  assert.equal(six.length, 6);
  says(`In the ${words[six.length]} that reached −200 nT or lower, 1st place missed by ${average(six, "first")} nT on average and 2nd place by ${average(six, "second")}`);
  says(`2nd place was closer in ${words[six.filter((d) => lead(d) > 0).length]} of them`);
});

test("the title holds for all ten of the biggest storms together", () => {
  const ten = [...big(newer), ...big(competition)];
  assert.equal(ten.length, 10);
  assert.ok(peakMiss(ten, "second") < peakMiss(ten, "first"));
  says(`Across all ten, 2nd place missed by ${average(ten, "second")} nT and 1st place by ${average(ten, "first")}`);
});

test("the rule set in advance found a clear gap on NASA's data, but not on the satellites' data", () => {
  const [nasa, satellites] = [version("nasa"), version("satellites")];
  assert.ok(nasa.low > 0 && satellites.low < 0);
  says(`On NASA’s data, 1st place missed by ${nasa.first} nT and 2nd place by ${nasa.second}, and the true gap was somewhere from ${Math.round(nasa.low)} to ${Math.round(nasa.high)} nT`);
  says(`the gap shrinks to ${satellites.gap.toFixed(1)} nT`);
});

test("2nd place leads in all five versions of the test, but only the original shows a clear gap", () => {
  assert.equal(rule.length, 5);
  assert.ok(rule.every((d) => d.gap > 0));
  assert.deepEqual(rule.filter((d) => d.clear).map((d) => d.id), ["nasa"]);
  for (const d of rule) assert.equal(d.clear, d.low > 0 || d.high < 0, "clear means the range leaves out zero");
  says("2nd place came closer on average in all five versions of the test, but only the original shows a clear gap");
});

test("the gap chart names every version and its scale fits every range", () => {
  for (const d of rule) {
    assert.ok(VERSIONS[d.id], `${d.id} needs a name`);
    assert.ok(d.low >= SCALE[0] && d.high <= SCALE.at(-1));
  }
  assert.ok(VERSIONS.satellitesBest.includes(version("satellitesBest").storms));
});

test("the May 2024 figures match the results", () => {
  const storm = newer.find((d) => d.storm === "S20240511"), peak = lowest(may, "observed");
  assert.equal(storm, lowest(newer, "observed"), "the biggest of the newer storms");
  says("the biggest of the newer storms");
  assert.equal(storm.observed, peak.observed);
  says(`reaching ${nT(peak.observed)} nT at 02:00 UTC on 11 May`);
  assert.equal(peak.time, "2024-05-11T02:00Z");
  says(`At their deepest, 2nd place was about ${nT(storm.second)} nT short of the peak and 1st place about ${nT(storm.first)} nT short`);
  const first = lowest(may, "first");
  assert.equal((new Date(peak.time) - new Date(first.time)) / 3.6e6, 3);
  says(`1st place bottomed out at ${nT(first.first)} nT three hours before the peak`);
});

test("1st place leads over all hours and trails in strong storm hours", () => {
  const [first, second] = ["first", "second"].map((id) => errors.find((d) => d.id === id));
  assert.ok(first.all < second.all && first.strong > second.strong);
});

test("each heading sits with the chart that backs it up", () => {
  const card = (heading) => page.split("<article").find((d) => d.includes(`<h2>${heading}</h2>`)) ?? "";
  assert.ok(card("The 2nd-place model handled the biggest storms better").includes('id="newer"'));
  assert.ok(card("Only the original test shows a clear gap").includes('id="gap"'));
  assert.ok(card("The overall score says little about big storms").includes('id="errors"'));
});
