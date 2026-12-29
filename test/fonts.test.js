import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";
import {test} from "node:test";
import config from "../observablehq.config.js";

test("fonts come from the site itself, with their licenses, and never from another company's server", () => {
  assert.deepEqual(config.globalStylesheets, []);
  assert.doesNotMatch(readFileSync("src/style.css", "utf8"), /@import|url\(["']?(https?:)?\/\//);
  const files = [...config.head({path: "/"}).matchAll(/url\("([^"]+)"\)/g)].map(([, url]) => url);
  assert.equal(files.length, 2);
  for (const url of files) {
    const file = url.match(/^\/_file\/(fonts\/.+)\.woff2$/)[1];
    assert.ok(existsSync(`src/${file}.woff2`) && existsSync(`src/${file}-license.txt`), file);
  }
});
