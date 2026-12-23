import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import config from "../observablehq.config.js";
import {addressOf, pageAt} from "../src/projects.js";

const head = (path) => config.head({path});
const tag = (name, path = "/index") => head(path).match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)">`))?.[1];

test("every page has its own title, description and address, and a large picture for shared links", () => {
  for (const page of config.dynamicPaths) {
    const {title, description} = pageAt(addressOf(page));
    assert.ok(head(page).includes(`<title>${title}</title>`));
    assert.equal(tag("og:title", page), title);
    assert.equal(tag("description", page), description);
    assert.equal(tag("og:description", page), description);
    assert.ok(head(page).includes(`<link rel="canonical" href="${tag("og:url", page)}">`));
    assert.ok(tag("og:image:alt", page));
    assert.equal(tag("twitter:card", page), "summary_large_image");
  }
  assert.equal(new Set(config.dynamicPaths.map((page) => tag("og:url", page))).size, config.dynamicPaths.length);
});

test("every page is hidden from search engines for now", () => {
  for (const page of config.dynamicPaths) assert.equal(tag("robots", page), "noindex");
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
