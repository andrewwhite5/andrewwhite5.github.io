---
title: Andrew White
---

<div class="space">
<div id="globe" aria-hidden="true"></div>
<a class="pointer" id="pointer" tabindex="-1" aria-hidden="true"><span></span></a>
<div class="front">
<h1>Andrew White</h1>
<p>Questions I couldn’t leave alone, answered with data.</p>
<nav aria-label="Projects"><h2>Projects</h2><div id="projectLinks"></div></nav>
</div>
<div id="spaceSlot">
<button id="reset" aria-label="Reset the globe" title="Reset the globe" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M4.6 10A8 8 0 1 1 4 14"/></svg></button>
<section class="weather" aria-label="Space weather">
<p id="reading">Loading the latest reading…</p>
<p id="explain">The aurora here follows Dst, a measure of how disturbed Earth’s magnetic field is. The further below zero, the stronger the storm.</p>
<div class="scale">
<label for="dst">Drag to change the storm</label>
<input id="dst" type="range" min="0" max="406" step="1" value="0" disabled>
<div class="marks"><button id="latest" disabled>Latest</button><button id="storm" disabled>May 2024 peak</button></div>
</div>
</section>
</div>
</div>
<div id="haze" aria-hidden="true"></div>
<div id="project" hidden>
<div class="sky" aria-hidden="true"><canvas id="stars"></canvas><canvas id="aurora"></canvas></div>
<header class="hero">
<div class="intro">
<a class="back" href="#">Back to Earth</a>
<h1 class="projectTitle" tabindex="-1"></h1>
</div>
<div id="groundSlot"></div>
<svg class="trees" aria-hidden="true"><path class="far"/><path class="near"/></svg>
</header>
<main class="ground">
<article class="card wide">
<div class="finding">
<h2>The 2nd-place model handled big storms better</h2>
<p>NOAA’s MagNet competition ranked models that forecast geomagnetic storms from the solar wind. I retrained its top two and checked how far each one’s forecast missed the peak of every storm.</p>
<p><strong>How to read the charts:</strong> each storm has two dots, one for each model. The lower the dot, the smaller the miss, in nanoteslas (nT).</p>
</div>
<div class="pair">
<figure>
<figcaption>38 storms in the competition’s test data</figcaption>
<div class="chart" id="competition"></div>
<details><summary>Show the numbers</summary><div class="scroll"><table><thead><tr><th>Storm</th><th>Lowest Dst</th><th>1st place miss</th><th>2nd place miss</th></tr></thead><tbody id="competitionNumbers"></tbody></table></div></details>
</figure>
<figure>
<figcaption>27 storms from 2021 to October 2026</figcaption>
<div class="chart" id="newer"></div>
<details><summary>Show the numbers</summary><div class="scroll"><table><thead><tr><th>Storm</th><th>Lowest Dst</th><th>1st place miss</th><th>2nd place miss</th></tr></thead><tbody id="newerNumbers"></tbody></table></div></details>
</figure>
</div>
<div class="finding">
<p>In the competition’s storms, the two were about even: 1st place missed the peak by 38 nT on average and 2nd place by 39 nT. Each was closer in half of them. In the newer storms, 1st place missed by 37 nT and 2nd place by 27 nT, and 2nd place was closer in all six that reached −200 nT or lower. The competition’s four storms that strong were split two and two.</p>
<p class="caveat">I set the rule for comparing the models on the newer storms before scoring 1st place there. I only looked at the competition’s storms, and at the biggest ones on their own, after seeing those results. I don’t know why the gap only shows up in the newer storms.</p>
<a class="open" href="https://github.com/andrewwhite5/geomag-storm-forecast">See the geomagnetic storm audit on GitHub</a>
</div>
</article>
<article class="card">
<div class="finding">
<h2>In May 2024, the storm outran both models</h2>
<p>This was the biggest of the newer storms. At 21:00 UTC on 10 May, Dst had reached −277 nT, while 1st place’s forecast was −139 and 2nd place’s −127. At the peak five hours later, 2nd place was at −309 nT and 1st place only −215.</p>
<p>Both forecasts kept falling after the peak had passed. At their deepest, 1st place was about 125 nT short of the peak and 2nd place about 55 nT short.</p>
<p class="caveat">These are one-hour-ahead forecasts made from NASA’s cleaned-up solar wind data (OMNI), so they don’t show how the models would do live. Both also run about an hour late on that data, which they didn’t on the competition’s, probably because OMNI’s times are shifted to when the wind reaches Earth. Even an hour earlier, both would have fallen well short.</p>
</div>
<figure>
<figcaption>Dst during the May 2024 storm, in nT <span class="keys"><span class="key"><i class="observed"></i>Observed</span> <span class="key"><i class="first"></i>1st place</span> <span class="key"><i class="second"></i>2nd place</span></span></figcaption>
<div class="chart" id="may"></div>
<details><summary>Show the numbers</summary><div class="scroll"><table><thead><tr><th>Hour (UTC)</th><th>Observed</th><th>1st place</th><th>2nd place</th></tr></thead><tbody id="mayNumbers"></tbody></table></div></details>
</figure>
</article>
<article class="card">
<div class="finding">
<h2>The overall score hid the difference</h2>
<p>Across all hours since 2021, 1st place is still slightly ahead. But strong storm hours, at −100 nT or lower, are only about 0.6% of them. A model can do badly there and still post a good overall score.</p>
<p>My rule looked at the peak of every newer storm instead. 1st place missed by 36.9 nT and 2nd place by 27.2 nT. With only 27 storms, the true gap could be anywhere from 1 to 19 nT. That leaves out zero, so it counts as a clear difference.</p>
</div>
<figure>
<figcaption>Typical forecast error (RMSE), in nT. Lower is better.</figcaption>
<table class="errors"><thead><tr><th>Method</th><th>All hours</th><th>Strong storm hours</th></tr></thead><tbody id="errors"></tbody></table>
<p class="readout">The bottom two start from the latest measured Dst, which the models never see, so comparing the two groups isn’t like for like.</p>
</figure>
</article>
<footer>
<p>Dst comes from the <a href="https://wdc.kugi.kyoto-u.ac.jp/wdc/Sec3.html">WDC for Geomagnetism, Kyoto</a>. The latest reading is taken from <a href="https://services.swpc.noaa.gov/products/kyoto-dst.json">NOAA’s copy of the Kyoto feed</a>, and the storm values are provisional. Model forecasts and scores are averages of five training runs. The models are by Ammar Ali (1st place) and Belinda Trotta (2nd place), and the physics formula is from O’Brien and McPherron (2000). The <a href="https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/">day</a> and <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/">night</a> images of Earth are from NASA Earth Observatory.</p>
</footer>
</main>
</div>

```js
import {level, strength} from "./components/dst.js";
import {sky} from "./components/sky.js";
import {earth} from "./components/earth.js";
import {trees, treetops} from "./components/trees.js";
import {stormChart, stormTable} from "./components/stormChart.js";
import {dotsTable, stormDots} from "./components/stormDots.js";
import {errorBars} from "./components/errorBars.js";
import {lowest} from "./components/storms.js";
import {linkTo, projectAt, projects} from "./projects.js";

const now = await FileAttachment("data/space-weather.json").json();
const results = await FileAttachment("data/storms.json").json();

const $ = (id) => document.getElementById(id);
$("projectLinks").replaceChildren(...projects.map((project) =>
  Object.assign(document.createElement("a"), {href: linkTo(project), textContent: project.name})));
const [storms] = projects; // the project the aurora points to
$("pointer").href = linkTo(storms);
$("pointer").firstElementChild.textContent = storms.name;
document.querySelector(".projectTitle").textContent = storms.name;
trees(document.querySelector(".trees"));
const when = new Intl.DateTimeFormat("en-GB", {day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC"});
const peak = lowest(results.may, "observed").observed;
const globe = earth($("globe"), $("pointer"), {
  night: await FileAttachment("images/earth-night.jpg").url(),
  day: await FileAttachment("images/earth-day.jpg").url()
}, now.dst);
document.body.classList.toggle("flat", !globe);
const hazeTint = (dst) => $("haze").style.setProperty("--storm", `${100 * strength(dst)}%`);
const setSky = sky($("aurora"), $("stars"), now.dst, () => treetops(document.querySelector(".trees")));
const signed = (v) => `${v < 0 ? "−" : ""}${Math.abs(v)} nT`;

// The slider runs from 0 (left) to the May 2024 peak, or to the latest reading if that is ever deeper.
const slider = $("dst");
const depth = Math.max(0, -(now.dst ?? 0));
slider.max = Math.max(-peak, depth);
$("latest").parentElement.style.setProperty("--at", depth / slider.max);

function show(dst, note) {
  const strong = document.createElement("strong");
  strong.textContent = dst == null ? "No reading" : `${signed(dst)}, ${level(dst)}`;
  const line = document.createElement("span");
  line.textContent = note;
  $("reading").replaceChildren(strong, line);
  slider.value = -(dst ?? 0);
  slider.setAttribute("aria-valuetext", strong.textContent);
  setSky(dst);
  globe?.setDst(dst);
  hazeTint(dst);
}

const showLatest = () => show(now.dst, now.dst == null
  ? "NOAA couldn’t be reached when this page was built"
  : `Latest Dst, ${when.format(new Date(now.time))} UTC`);
const showPeak = () => show(peak, "May 2024 peak, 11 May, 02:00 UTC");

slider.oninput = () => {
  const dst = slider.value === "0" ? 0 : -slider.value;
  if (dst === peak) showPeak();
  else show(dst, "Your choice, not a reading");
};
$("latest").onclick = showLatest;
$("storm").onclick = showPeak;
for (const id of ["dst", "latest", "storm"]) $(id).disabled = false;
showLatest();
stormChart($("may"), results.may, "May 2024");
stormTable($("mayNumbers"), results.may);
for (const [id, name] of [["competition", "storms in the competition’s test data"], ["newer", "storms from 2021 to October 2026"]]) {
  stormDots($(id), results[id], name);
  dotsTable($(`${id}Numbers`), results[id]);
}
errorBars($("errors"), results.errors);

// Two views, chosen by the address: Earth, or one project. The haze hides the switch between them.
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const wanted = () => (projectAt(location.hash) ? "project" : "space");
const haze = (v) => ($("haze").style.opacity = v);
const fade = (from, to, ms) => new Promise((done) => {
  const move = $("haze").animate([{opacity: from}, {opacity: to}], {duration: ms, easing: "ease-in-out"});
  move.onfinish = () => (haze(to), done());
});

function swap(view) {
  const space = view === "space";
  document.documentElement.dataset.view = view;
  $("project").hidden = space;
  $(space ? "spaceSlot" : "groundSlot").append(document.querySelector(".weather"));
  document.title = space ? "Andrew White" : `${storms.name} | Andrew White`;
  scrollTo(0, 0);
}

// The views swap at 0.72 of the way down, before the globe gets close enough to look bare.
const SWAP = 0.72;
const cover = (near) => haze(Math.min(1, Math.max(0, (near - 0.5) / (SWAP - 0.5))));
if (globe) globe.onTurn = () => ($("reset").hidden = false);
$("reset").onclick = () => {
  globe.reset();
  $("reset").hidden = true;
};

let view = null, moving = false;
async function go() {
  if (moving || wanted() === view) return;
  moving = true;
  const next = wanted(), first = view === null, flying = globe && !calm.matches && !first;
  if (next === "project") {
    if (flying) await globe.fly(1, 2600, (near) => (cover(near), near >= SWAP));
    else if (!first) await fade(0, 1, 250);
    swap(next);
    globe?.show(false, 1);
    if (!first) {
      document.querySelector(".projectTitle").focus({preventScroll: true});
      await fade(1, 0, flying ? 800 : 250);
    }
  } else {
    if (!first) await fade(0, 1, flying ? 500 : 250);
    swap(next);
    globe?.show(true, flying ? SWAP : 0);
    $("reset").hidden = true;
    $("projectLinks").firstElementChild.focus({preventScroll: true});
    if (flying) await globe.fly(0, 2300, (near) => void cover(near));
    else if (!first) await fade(1, 0, 250);
  }
  view = next;
  moving = false;
  go(); // in case the address changed again during the move
}
window.leaving?.abort();
window.leaving = new AbortController();
addEventListener("hashchange", go, {signal: window.leaving.signal});
go();
```
