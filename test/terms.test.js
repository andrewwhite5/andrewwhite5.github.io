import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {TERMS} from "../src/components/terms.js";

test("every marked term has an explanation, and every explanation is used", () => {
  const files = ["src/[page].md", "src/components/errorBars.js"].map((file) => readFileSync(file, "utf8")).join("\n");
  const marked = [...files.matchAll(/data-term="(\w+)"|\bterm\("(\w+)"/g)].map((d) => d[1] ?? d[2]);
  assert.deepEqual([...new Set(marked)].sort(), Object.keys(TERMS).sort());
});

test("each card on the storm page marks a term the first time it's used, and only then", () => {
  const page = readFileSync("src/[page].md", "utf8");
  const storm = page.slice(page.indexOf('id="page-geomagnetic-storms"'), page.indexOf('id="page-lost-moon-rover"'));
  const words = {dst: /\bDst\b/, nt: /\bnT\b/, solarWind: /solar wind/, rmse: /RMSE/, interval: /confidence interval/};
  const explained = {"What is a geomagnetic storm?": ["dst", "nt"], "In May 2024, 2nd place came much closer to the peak": ["solarWind"]};
  explained["How I tested this"] = ["dst"]; // errorBars.js marks it, in the table above the text
  assert.deepEqual(Object.keys(words).sort(), Object.keys(TERMS).sort());
  for (const card of storm.split("<article").slice(1).map((d) => d.split("</article>")[0])) {
    const heading = card.match(/<h2>(.*?)<\/h2>/)[1];
    for (const [id, word] of Object.entries(words)) {
      const marks = card.split(`data-term="${id}">`).length - 1, text = card.replace(/<button class="term"[^>]*>/g, "[");
      const uses = text.match(word), wanted = uses && !explained[heading]?.includes(id);
      assert.equal(marks, wanted ? 1 : 0, `${id} in "${heading}"`);
      if (wanted) assert.ok(/\[[^<]*$/.test(text.slice(0, uses.index)), `the first ${id} in "${heading}" should be the marked one`);
    }
  }
});
