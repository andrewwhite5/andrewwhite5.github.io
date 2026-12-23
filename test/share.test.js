import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import config from "../observablehq.config.js";

const tag = (name) => config.head.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)">`))?.[1];

test("shared links get a title, a description and a large picture", () => {
  assert.equal(tag("og:title"), config.title);
  assert.ok(tag("og:description"));
  assert.equal(tag("description"), tag("og:description"));
  assert.ok(tag("og:image:alt"));
  assert.equal(tag("twitter:card"), "summary_large_image");
});

test("the picture has a full address, is copied into the built site, and is the size the page says", () => {
  assert.equal(tag("og:image"), `${tag("og:url")}share.jpg`);
  const {scripts} = JSON.parse(readFileSync("package.json", "utf8"));
  assert.match(scripts.postbuild, /src\/images\/share\.jpg.*dist\/share\.jpg/);
  const jpeg = readFileSync("src/images/share.jpg");
  let at = 2;
  while (![0xc0, 0xc2].includes(jpeg[at + 1])) at += 2 + jpeg.readUInt16BE(at + 2);
  assert.equal(jpeg.readUInt16BE(at + 7), Number(tag("og:image:width")));
  assert.equal(jpeg.readUInt16BE(at + 5), Number(tag("og:image:height")));
});
