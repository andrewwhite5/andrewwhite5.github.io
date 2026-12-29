import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {test} from "node:test";
import {day, hourUTC, yourHour} from "../src/components/dates.js";
import {stormTable} from "../src/components/stormChart.js";
import {dotsTable} from "../src/components/stormDots.js";

const at = new Date("2026-12-29T04:00:00Z");
const plain = (text) => text.replace(/\s/g, " "); // some browsers put a narrow space before AM and PM

test("storm times are in UTC, with the month first", () => {
  assert.equal(day(at), "Dec 29");
  assert.equal(hourUTC(at), "Dec 29, 04:00 UTC");
  assert.equal(hourUTC(new Date("2024-05-11T00:00:00Z")), "May 11, 00:00 UTC", "midnight isn't 24:00");
});

test("the live reading is in the visitor's own time zone, and names it", () => {
  assert.equal(plain(yourHour(at, "America/Denver")), "Dec 28, 9 PM MST");
  assert.equal(plain(yourHour(at, "Europe/London")), "Dec 29, 4 AM GMT");
  assert.equal(plain(yourHour(at, "Asia/Kolkata")), "Dec 29, 9:30 AM GMT+5:30", "keeps the minutes where zones are half an hour off");
  assert.equal(plain(yourHour(new Date("2026-07-01T04:00:00Z"), "America/Denver")), "Jun 30, 10 PM MDT", "follows daylight saving time");
});

test("dates in the text put the month first", () => {
  const files = ["src/[page].md", "src/projects.js", ...readdirSync("src/components").map((f) => `src/components/${f}`)];
  const month = "Jan(uary)?|Feb(ruary)?|Mar(ch)?|Apr(il)?|May|June?|July?|Aug(ust)?|Sep(tember)?|Oct(ober)?|Nov(ember)?|Dec(ember)?";
  for (const file of files) assert.doesNotMatch(readFileSync(file, "utf8"), new RegExp(`\\b\\d{1,2} (${month})\\b`), file);
});

test("the tables under the storm charts are filled in, with their dates", () => {
  const fill = (table, rows) => {
    const cells = [];
    table({replaceChildren() {}, insertRow: () => ({insertCell: () => ({set textContent(v) { cells.push(v); }})})}, rows);
    return cells;
  };
  const {may} = JSON.parse(readFileSync("src/data/storms.json", "utf8"));
  assert.match(fill(stormTable, may)[0], /^May \d+, \d\d:00$/);
  assert.ok(fill(dotsTable, [{storm: "S20240510", observed: -406, first: -311, second: -376}]).includes("May 10, 2024"));
});
