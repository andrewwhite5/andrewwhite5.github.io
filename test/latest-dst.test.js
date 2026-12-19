import assert from "node:assert/strict";
import {test} from "node:test";
import {latestDst} from "../src/data/latest-dst.js";

const NONE = {dst: null, time: null};
const reply = (rows, ok = true, status = 200) => async () => ({ok, status, json: async () => rows});

test("uses the newest hour, marked as UTC", async () => {
  const rows = [{time_tag: "2026-12-16T09:00:00", dst: -12}, {time_tag: "2026-12-16T10:00:00", dst: -17}];
  assert.deepEqual(await latestDst(reply(rows)), {dst: -17, time: "2026-12-16T10:00:00Z"});
});

test("skips hours without a value, and keeps a reading of 0", async () => {
  const rows = [{time_tag: "2026-12-16T09:00:00", dst: 0}, {time_tag: "2026-12-16T10:00:00", dst: null}];
  assert.deepEqual(await latestDst(reply(rows)), {dst: 0, time: "2026-12-16T09:00:00Z"});
});

test("gives no reading when the time can't be read", async () => {
  const said = [];
  assert.deepEqual(await latestDst(reply([{time_tag: "soon", dst: -12}]), (line) => said.push(line)), NONE);
  assert.ok(said[0].includes("time"), `${said}`);
});

test("gives no reading when the feed is empty", async () => assert.deepEqual(await latestDst(reply([])), NONE));

test("gives no reading, and says why, when NOAA fails", async () => {
  const offline = async () => { throw new Error("offline"); };
  for (const [get, why] of [[offline, "offline"], [reply([], false, 503), "HTTP 503"], [reply({}), "not a function"]]) {
    const said = [];
    assert.deepEqual(await latestDst(get, (line) => said.push(line)), NONE);
    assert.ok(said.length === 1 && said[0].includes(why), `${said}`);
  }
});
