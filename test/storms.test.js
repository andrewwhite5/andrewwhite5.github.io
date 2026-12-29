import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {lead, lowest, peakMiss} from "../src/components/storms.js";
import {SCALE, VERSIONS} from "../src/components/gapChart.js";
import {nT} from "../src/components/svg.js";

const {may, newer, competition, errors, rule} = JSON.parse(readFileSync("src/data/storms.json", "utf8"));
const version = (id) => rule.find((d) => d.id === id);
const page = readFileSync("src/[page].md", "utf8").replace(/<button class="term"[^>]*>(.*?)<\/button>/g, "$1"); // read as a visitor would
const says = (text) => assert.ok(page.includes(text), `the page should say "${text}"`);
const average = (storms, model) => nT(peakMiss(storms, model));
const big = (storms) => storms.filter((d) => d.observed <= -200);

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

test("the main results: about even, then a lead that isn't clear, then the widest gap in the ten biggest storms", () => {
  says(`In the competition’s ${competition.length} storms, the models were about even, with a mean absolute peak error of ${average(competition, "first")} nT for 1st place and ${average(competition, "second")} nT for 2nd`);
  const {first, second, low, high} = version("satellites");
  assert.ok(Math.abs(first - peakMiss(newer, "first")) < 0.1 && Math.abs(second - peakMiss(newer, "second")) < 0.1);
  assert.ok(low < 0 && high > 0, "the interval includes zero");
  says(`In the ${newer.length} newer storms, 2nd place led ${average(newer, "second")} nT to ${average(newer, "first")}, but the 95% confidence interval for the gap (${nT(low)} to ${nT(high)} nT) includes zero`);
  const ten = [...big(newer), ...big(competition)], gap = (storms) => peakMiss(storms, "first") - peakMiss(storms, "second");
  assert.equal(ten.length, 10);
  assert.ok(gap(ten) > gap(newer) && gap(ten) > gap(competition));
  says(`In the ten at −200 nT or lower, its mean error was ${average(ten, "second")} nT and 1st place’s was ${average(ten, "first")}`);
  const others = [...newer, ...competition].filter((d) => !ten.includes(d));
  for (const model of ["first", "second"]) assert.ok(Math.abs(peakMiss(others, model) - 30) < 1);
  says(`In the other ${others.length}, both were about 30`);
});

// A 95% bootstrap interval for the average lead, resampling storms, as in the geomag-storm-forecast repo.
function interval(storms) {
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const leads = storms.map(lead), draws = Array.from({length: 20000}, () => {
    let sum = 0;
    for (let i = 0; i < leads.length; i++) sum += leads[Math.floor(next() * leads.length)];
    return sum / leads.length;
  }).sort((a, b) => a - b);
  return [draws[500], draws[19499]];
}

test("the interval worked out here agrees with the one in the results", () => {
  const [low, high] = interval(newer), {low: savedLow, high: savedHigh} = version("satellites");
  assert.ok(Math.abs(low - savedLow) < 0.4 && Math.abs(high - savedHigh) < 0.4);
});

test("the ten biggest storms: the interval, the split, and how much single storms matter", () => {
  const [six, four] = [big(newer), big(competition)], ten = [...six, ...four], [low, high] = interval(ten);
  assert.deepEqual([six.length, four.length], [6, 4]);
  says(`The interval for the gap in those ten is ${nT(low)} to ${nT(high)} nT`);
  says(`1st place did better across the competition’s four (${average(four, "first")} nT against ${average(four, "second")}), while 2nd place did better across the six newer ones (${average(six, "second")} nT against ${average(six, "first")})`);
  const gap = (storms) => peakMiss(storms, "first") - peakMiss(storms, "second");
  const without = (storm) => gap(ten.filter((d) => d !== storm)), all = ten.map(without);
  const may2024 = ten.find((d) => d.storm === "S20240511"), worst = ten.reduce((a, b) => (b.second > a.second ? b : a));
  assert.deepEqual([without(may2024), without(worst)], [Math.min(...all), Math.max(...all)], "the two storms that matter most");
  assert.ok(all.every((d) => d > 0), "2nd place leads whichever storm is left out");
  assert.ok(competition.includes(worst) && gap(four) < 0 && gap(four.filter((d) => d !== worst)) > 0, "that storm is why 1st place leads there");
  says(`The gap is ${nT(gap(ten))} nT, but it falls to ${nT(without(may2024))} without May 2024, and rises to ${nT(without(worst))} without the competition storm that 2nd place missed by ${nT(worst.second)} nT`);
});

test("the rule set in advance found a clear gap on NASA's data, but not on the satellites' data", () => {
  const [nasa, satellites] = [version("nasa"), version("satellites")];
  assert.ok(nasa.low > 0 && satellites.low < 0);
  says(`1st place missed by ${nasa.first} nT and 2nd place by ${nasa.second}. The interval was ${Math.round(nasa.low)} to ${Math.round(nasa.high)} nT`);
  says(`On the satellite readings, the gap is ${satellites.gap.toFixed(1)} nT and the interval includes zero`);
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
  says(`the biggest of the ${newer.length} newer storms`);
  assert.equal(storm.observed, peak.observed);
  says(`reaching ${nT(peak.observed)} nT at 02:00 UTC on May 11`);
  assert.equal(peak.time, "2024-05-11T02:00Z");
  const short = (key) => nT(lowest(may, key)[key] - peak.observed); // as drawn on the chart
  says(`At their deepest, 2nd place was about ${short("second")} nT short of the peak and 1st place about ${short("first")} nT short`);
  const first = lowest(may, "first");
  assert.equal((new Date(peak.time) - new Date(first.time)) / 3.6e6, 3);
  says(`1st place bottomed out at ${nT(first.first)} nT three hours before the peak`);
  const second = lowest(may, "second");
  assert.equal((new Date(second.time) - new Date(peak.time)) / 3.6e6, 3);
  says(`its lowest point, ${nT(second.second)} nT, three hours after the peak`);
});

test("1st place leads over all hours and trails in strong storm hours", () => {
  const [first, second] = ["first", "second"].map((id) => errors.find((d) => d.id === id));
  assert.ok(first.all < second.all && first.strong > second.strong);
  says(`1st place has the lower RMSE, ${first.all} nT against ${second.all}`);
  says(`2nd place has ${second.strong} nT and 1st place ${first.strong}`);
  const simple = errors.filter((d) => d.seesDst), models = errors.filter((d) => !d.seesDst);
  for (const key of ["all", "strong"]) assert.ok(Math.max(...simple.map((d) => d[key])) < Math.min(...models.map((d) => d[key])), "the bottom two beat all three models");
});

test("each heading sits with the chart that backs it up", () => {
  const card = (heading) => page.split(/<article|<section class="part"/).find((d) => d.includes(`>${heading}</h`)) ?? "";
  assert.ok(card("2nd place’s lead in big storms isn’t certain").includes('id="newer"'));
  assert.ok(card("Only the original test shows a clear gap").includes('id="gap"'));
  assert.ok(card("The overall score says little about big storms").includes('id="errors"'));
});
