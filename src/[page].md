---
title: null
---

<div class="space">
<div id="globe" aria-hidden="true"></div>
<a class="behind" id="behind"><span></span></a>
<a class="pointer" id="earthPointer" tabindex="-1" aria-hidden="true"><span></span></a>
<a class="pointer" id="moonPointer" tabindex="-1" aria-hidden="true"><span></span></a>
<div class="front">
<h1>Andrew White</h1>
<p>A collection of my data projects.</p>
<nav aria-label="Projects"><h2>Projects</h2><div id="projectLinks"></div><a id="credit"></a></nav>
</div>
<div id="spaceSlot">
<button class="icon" id="reset" aria-label="Reset the globe" title="Reset the globe" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v6h6M4.6 10A8 8 0 1 1 4 14"/></svg></button>
<section class="weather" aria-label="Space weather">
<p id="reading">Loading the latest reading…</p>
<button class="icon" id="trade" aria-label="Storm slider" aria-expanded="false" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15l7-7 7 7"/></svg></button>
<div class="scale">
<p id="explain">The aurora here follows Dst, a measure of how disturbed Earth’s magnetic field is. The further below zero, the stronger the storm.</p>
<label for="dst">Drag to change the storm</label>
<input id="dst" type="range" min="0" max="406" step="1" value="0" disabled>
<div class="marks"><button class="quiet" id="latest" disabled>Latest</button><button class="quiet" id="storm" disabled>May 2024 peak</button></div>
</div>
</section>
</div>
</div>
<div id="haze" aria-hidden="true"></div>
<div class="project" id="page-geomagnetic-storms" hidden>
<div class="sky" aria-hidden="true"><canvas id="stars"></canvas><canvas id="aurora"></canvas></div>
<header class="hero">
<div class="intro">
<a class="back" href="/">Back to Earth</a>
<h1 class="projectTitle" tabindex="-1"></h1>
<p class="status badge"></p>
</div>
<div id="groundSlot"></div>
<svg class="trees" aria-hidden="true"><path class="far"/><path class="near"/></svg>
</header>
<main class="ground">
<article class="card opening">
<div class="finding">
<h2>In May 2024, a storm from the Sun hit Earth</h2>
<p>It sent <a href="https://science.nasa.gov/science-research/heliophysics/what-nasa-is-learning-from-the-biggest-geomagnetic-storm-in-20-years/">GPS-guided tractors off course</a> in planting season, pushed flights across the Atlantic farther south, and lit up skies <a href="https://www.cbsnews.com/news/how-do-solar-storms-affect-electronics-gps-power-grid-internet">as far south as Mexico</a>.</p>
<p>Nobody can stop a storm like that, but a good forecast gives people time to prepare. I tested how well the top two models from a forecasting competition handle the big ones.</p>
</div>
</article>
<article class="card">
<div class="finding">
<h2>What is a geomagnetic storm?</h2>
<p>It’s what happens when a cloud of charged particles from the Sun disturbs the magnetic field around Earth.</p>
</div>
<figure class="sunstorm" id="sunstorm">
<div class="scene">
<canvas class="glass" aria-hidden="true"></canvas>
<canvas class="sheet" role="img" aria-label="An animated illustration in four scenes. The text below describes each one."></canvas>
<p class="unscaled">Not to scale</p>
<p class="caption" aria-live="polite"></p>
<button class="icon left" aria-label="Previous scene"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
<button class="icon right" aria-label="Next scene"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
</div>
<ol id="sunstormSteps">
<li data-line="A cloud of charged particles erupts from the Sun."><strong>A cloud of particles erupts from the Sun.</strong> The cloud is made of charged particles and carries its own magnetic field. Telescopes in space can see it leave. Most clouds take a few days to reach Earth, but the fastest arrive in <a href="https://www.spaceweather.gov/phenomena/coronal-mass-ejections">less than a day</a>.</li>
<li data-line="Satellites measure it before it reaches Earth."><strong>Satellites measure it before it reaches Earth.</strong> These satellites sit about <a href="https://science.nasa.gov/mission/dscovr/">1.5 million km</a> from Earth, 1% of the way to the Sun. Their readings often give <a href="https://www.spaceweather.gov/phenomena/coronal-mass-ejections">15 to 60 minutes</a> of warning, and they’re the input to the models I tested.</li>
<li data-line="The cloud disturbs Earth’s magnetic field."><strong>The cloud disturbs Earth’s magnetic field.</strong> Most of the cloud flows around Earth’s field. If the cloud’s magnetic field points the opposite way to Earth’s, some of its particles get in, mainly through the long tail on the night side.</li>
<li data-line="Some particles stay trapped, and the aurora grows."><strong>Some particles stay trapped around Earth.</strong> Trapped particles circle Earth in a ring. Others follow the field down toward the poles and cause the aurora. On the ground, GPS becomes less accurate, and unwanted currents can flow through power lines.</li>
</ol>
</figure>
<div class="finding">
<p><strong>How strong is a storm?</strong> Scientists use a number called Dst, which tracks how much a ring of trapped particles around Earth weakens its magnetic field at the ground. It’s measured in nanoteslas (nT). Near zero is quiet, −100 is an intense storm, and May 2024 reached −406.</p>
</div>
</article>
<article class="card">
<div class="finding">
<h2>In May 2024, 2nd place came much closer to the peak</h2>
<p>NOAA, the US weather and ocean agency, ran a competition called MagNet to find the best models for forecasting <button class="term" data-term="dst">Dst</button>. The models use readings of the solar wind, the stream of particles that always flows from the Sun. I retrained the 1st place and 2nd place models and gave them the readings from May 2024, to see what they would have forecast an hour ahead. The replay shows them trying to keep up.</p>
</div>
<figure class="replay">
<div class="window" aria-hidden="true"><canvas class="stars"></canvas><canvas class="aurora"></canvas><svg class="trees"><path class="far"/><path class="near"/></svg><p id="mayHour"></p></div>
<button class="solid play" id="mayPlay"></button>
<figcaption><span>Dst during the May 2024 storm, in <button class="term" data-term="nt">nT</button></span> <span class="keys"><span class="key"><i class="observed"></i>Observed</span> <span class="key"><i class="first"></i>1st place</span> <span class="key"><i class="second"></i>2nd place</span></span></figcaption>
<div class="chart" id="may"></div>
<details><summary>Show the numbers</summary><div class="scroll"><table><thead><tr><th>Hour (UTC)</th><th>Observed</th><th>1st place</th><th>2nd place</th></tr></thead><tbody id="mayNumbers"></tbody></table></div></details>
</figure>
<div class="finding">
<p>This was the biggest of the 27 newer storms I tested, reaching −406 nT at 02:00 UTC on 11 May. Both models followed Dst down as it fell. 1st place bottomed out at −311 nT three hours before the peak, then eased off while the storm kept deepening. 2nd place eased off less, then fell further, and reached its lowest point, −376 nT, three hours after the peak. At their deepest, 2nd place was about 30 nT short of the peak and 1st place about 95 nT short.</p>
<p class="caveat">The forecasts were run afterwards on saved copies of the satellites’ real-time readings, the same kind of data the models were trained on. The sky is an illustration that follows the observed Dst.</p>
</div>
</article>
<article class="card">
<div class="finding">
<h2>2nd place’s lead in big storms isn’t certain</h2>
<p>One storm could be luck, so I checked 65 of them. For each storm, I measured each model’s peak error: the difference between the lowest <button class="term" data-term="dst">Dst</button> it forecast and the lowest Dst observed, even if they came at different hours.</p>
<p><strong>How to read the charts:</strong> each storm has two dots, one for each model. The lower the dot, the smaller the miss, in <button class="term" data-term="nt">nT</button>.</p>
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
<p>In the competition’s 38 storms, the models were about even, with a mean absolute peak error of 38 nT for 1st place and 39 nT for 2nd. In the 27 newer storms, 2nd place led 28 nT to 34, but the <button class="term" data-term="interval">95% confidence interval</button> for the gap (−2 to 15 nT) includes zero. My first test, on NASA’s cleaned-up data, did find a clear gap (1 to 19 nT), but only just. I show the satellites’ real-time readings here because they’re the kind of data the models were trained on.</p>
<p>2nd place’s lead comes from the biggest storms. In the ten at −200 nT or lower, its mean error was 61 nT and 1st place’s was 74. In the other 55, both were about 30.</p>
<p>That lead isn’t certain. The interval for the gap in those ten is −17 to 36 nT, and two storms matter most. The gap is 12 nT, but it falls to 6 without May 2024, and rises to 25 without the competition storm that 2nd place missed by 236 nT. That one storm is also why 1st place did better across the competition’s four (85 nT against 94), while 2nd place did better across the six newer ones (40 nT against 67).</p>
<p class="caveat">I chose the −200 nT cutoff after seeing the results, so this describes what happened rather than testing it.</p>
</div>
</article>
<article class="card">
<details class="how">
<summary><h2>How I tested this</h2><span>Retrained models, a rule set in advance, and overall scores</span></summary>
<p>The charts above use the same kind of input the models were trained on: real-time readings from the satellites that watch the <button class="term" data-term="solarWind">solar wind</button>. I also tried other data and other ways to score the models.</p>
<section class="part">
<div class="finding">
<h3>My 2nd place model matches the original code</h3>
<p>I trained each model five times and averaged the errors. On the competition’s full test file, 1st place’s <button class="term" data-term="rmse">RMSE</button> was 11.67 <button class="term" data-term="nt">nT</button> and 2nd place’s was 11.85. The published scores are 11.13 and 11.25, but they seem to cover only part of those hours, so they aren’t an exact comparison.</p>
<p>As a stronger check, I ran the 2nd place author’s original code. It averaged 11.85 nT too. I haven’t done that for 1st place. The <a href="https://github.com/andrewwhite5/geomag-storm-forecast#port-check-result">details are on GitHub</a>.</p>
</div>
</section>
<section class="part">
<div class="finding">
<h3>Only the original test shows a clear gap</h3>
<p>Before testing, I set a rule for comparing the two: take the gap in mean absolute peak error, then get a <button class="term" data-term="interval">95% confidence interval</button> for it by resampling the storms (a bootstrap). The gap only counts as clear if the interval excludes zero. I first ran it on NASA’s cleaned-up data, where 1st place missed by 36.9 nT and 2nd place by 27.2. The interval was 1 to 19 nT, which counts as clear, but only just.</p>
<p>NASA’s data differs from the readings the models were trained on. It’s cleaned up, and its times are shifted by about an hour, to when the solar wind reaches Earth. On the satellite readings, the gap is 6.3 nT and the interval includes zero.</p>
<p>The other versions undo NASA’s time shift, drop readings marked as suspect, or keep only the 21 storms with the best data. 2nd place came closer on average in all five versions of the test, but only the original shows a clear gap. The versions reuse the same storms, so they show how much the choice of data matters. They aren’t five separate confirmations. I added the other four, and the check on the competition’s 38 storms, after seeing the first result.</p>
</div>
<figure>
<figcaption>How much closer 2nd place came to storm peaks, in nT</figcaption>
<div class="chart" id="gap"></div>
</figure>
</section>
<section class="part">
<div class="finding">
<h3>The overall score says little about big storms</h3>
<p>Across all hours since 2021, 1st place has the lower RMSE, 12.6 nT against 13.3. In strong storm hours, at −100 nT or lower, the order flips: 2nd place has 44.3 nT and 1st place 58.4. Those hours are only about 0.6% of the total, so the overall score hides it. The order didn’t flip on the competition’s test data, where 1st place had 52 nT and 2nd place 58, mostly because of the one storm that 2nd place missed by 236 nT.</p>
<p class="caveat">The table uses NASA’s data, because it’s the only kind that covers every hour since 2021.</p>
</div>
<figure>
<figcaption><span>Typical size of a miss (RMSE), in nT. Lower is better.</span></figcaption>
<table class="errors"><thead><tr><th>Method</th><th>All hours</th><th>Strong storm hours</th></tr></thead><tbody id="errors"></tbody></table>
<p class="readout">The tutorial model is the example the competition gave to entrants. The bottom two beat all three models, but they start from the latest measured Dst, which the models never see. That shows how much a recent reading helps.</p>
</figure>
</section>
</details>
</article>
<article class="card">
<div class="finding">
<h2>What I’d take from this</h2>
<p>I’d lean toward 2nd place for big storms, but these results can’t settle it. Ten storms are too few, one or two of them change the size of the gap a lot, and I chose the −200 <button class="term" data-term="nt">nT</button> cutoff after seeing the results.</p>
<p>I’m surer about how to judge the models: on peak error as well as overall <button class="term" data-term="rmse">RMSE</button>. 1st place has the lower RMSE across all hours since 2021, but 2nd place does in strong storm hours, and the overall score hides that. Next, I’d test the same cutoff on new storms as they happen.</p>
<a class="solid" href="https://github.com/andrewwhite5/geomag-storm-forecast">See the geomagnetic storm audit on GitHub</a>
</div>
</article>
<footer>
<p>Dst comes from the <a href="https://wdc.kugi.kyoto-u.ac.jp/wdc/Sec3.html">WDC for Geomagnetism, Kyoto</a>. The latest reading is taken from <a href="https://services.swpc.noaa.gov/products/kyoto-dst.json">NOAA’s copy of the Kyoto feed</a>, and the storm values are provisional. Model forecasts and scores are averages of five training runs. The real-time solar wind readings are from NOAA’s DSCOVR and NASA’s ACE satellites, and the cleaned-up data is NASA’s OMNI. The models are by Ammar Ali (1st place) and Belinda Trotta (2nd place), and the physics formula is from O’Brien and McPherron (2000).</p>
</footer>
</main>
</div>
<div class="project lunar" id="page-lost-moon-rover" hidden>
<header class="hero">
<div class="intro">
<a class="back" href="/moon">Back to the Moon</a>
<h1 class="projectTitle" tabindex="-1"></h1>
<p class="status badge"></p>
</div>
</header>
<main class="ground">
<article class="card">
<div class="finding">
<h2>Finding a rover from what it sees</h2>
<p>There’s no GPS on the Moon. A rover that loses track of its position can still look around, so one way to find it is to match what it sees to a map made from orbit.</p>
<p>That’s the task in <a href="https://kelvins.esa.int/lunar-x-view/">Lunar X-view</a>, a European Space Agency competition. Its images are computer-generated from real Moon terrain. Each one shows the full circle around the rover, and the model has to work out where on the map it was taken.</p>
</div>
<div class="rover-demo" id="roverDemo">
<p class="try"><strong>Try it:</strong> drag the rover around the map, and drag its view or press its arrows to look around. The competition asks for the reverse: given the view, find the spot on the map.</p>
<figure>
<figcaption>The map from above</figcaption>
<div class="area" tabindex="0" role="group" aria-label="Map of the ground. Use the arrow keys to move the rover."><div class="clip"><canvas class="map" width="640" height="640"></canvas><i class="cone"></i></div><i class="rover"></i></div>
</figure>
<figure>
<figcaption>What the rover sees</figcaption>
<div class="scene"><canvas class="view" tabindex="0" role="img" aria-label="What the rover sees. Use the left and right arrow keys to look around."></canvas>
<button class="icon left" aria-label="Look left"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
<button class="icon right" aria-label="Look right"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
<div class="compass" aria-hidden="true"></div>
<p class="unseen" id="facing" aria-live="polite"></p>
<p class="readout">This ground is simulated. It isn’t from the competition or a real place on the Moon. The map is 2 km wide, with north at the top, and heights are true to scale.</p>
</figure>
</div>
</article>
<article class="card">
<div class="finding">
<h2>Results will come after the competition</h2>
<p>I’m working on this now. The competition ends on 31 March 2027, and I’ll add my method, results, and code after that.</p>
</div>
</article>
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
import {gapChart} from "./components/gapChart.js";
import {player} from "./components/player.js";
import {sunstorm} from "./components/sunstorm.js";
import {lowest, pace} from "./components/storms.js";
import {explainTerms, term} from "./components/terms.js";
import {roverDemo} from "./components/terrain.js";
import {addressOf, bodies, bodyAt, linkTo, oldLink, pageAt, paths, projectAt, projects} from "./projects.js";

const now = await FileAttachment("data/space-weather.json").json();
const results = await FileAttachment("data/storms.json").json();

const $ = (id) => document.getElementById(id);
const pageOf = (project) => $(`page-${project.id}`);
$("projectLinks").replaceChildren(...projects.map((project) => {
  const link = Object.assign(document.createElement("a"), {href: linkTo(project)});
  const name = document.createElement("span"), status = Object.assign(document.createElement("small"), {className: "badge"});
  name.textContent = project.name;
  status.textContent = project.status;
  link.append(name, " ", status);
  return link;
}));
for (const project of projects) {
  $(`${project.body}Pointer`).href = linkTo(project);
  $(`${project.body}Pointer`).firstElementChild.textContent = project.name;
  pageOf(project).querySelector(".projectTitle").textContent = project.name;
  pageOf(project).querySelector(".status").textContent = project.status;
}
let demoReady = false; // the rover demo is built the first time its page opens
const [heroTrees, mayTrees] = document.querySelectorAll(".trees");
for (const row of [heroTrees, mayTrees]) trees(row);
const when = new Intl.DateTimeFormat("en-GB", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC"});
const peak = lowest(results.may, "observed").observed;
const globe = earth($("globe"), {earth: $("earthPointer"), moon: $("moonPointer")}, $("behind"), {
  night: await FileAttachment("images/earth-night.jpg").url(),
  day: await FileAttachment("images/earth-day.jpg").url(),
  moon: await FileAttachment("images/moon.jpg").url(),
  moonSlopes: await FileAttachment("images/moon-slopes.jpg").url()
}, now.dst);
document.body.classList.toggle("flat", !globe);
const hazeTint = (dst) => $("haze").style.setProperty("--storm", `${100 * strength(dst)}%`);
const setSky = sky($("aurora"), $("stars"), now.dst, () => treetops(heroTrees));
const minus = (v) => `${v < 0 ? "−" : ""}${Math.abs(v)}`;
const signed = (v) => `${minus(v)} nT`;

// The slider runs from 0 (left) to the May 2024 peak, or to the latest reading if that is ever deeper.
const slider = $("dst");
const depth = Math.max(0, -(now.dst ?? 0));
slider.max = Math.max(-peak, depth);
$("latest").parentElement.style.setProperty("--at", depth / slider.max);

function show(dst, note) {
  const strong = document.createElement("strong");
  if (dst == null) strong.textContent = "No reading";
  else strong.append(`${minus(dst)} `, term("nt", "nT"), `, ${level(dst)}`);
  const line = document.createElement("span");
  line.append(...note);
  $("reading").replaceChildren(strong, line);
  slider.value = -(dst ?? 0);
  slider.setAttribute("aria-valuetext", strong.textContent);
  setSky(dst);
  globe?.setDst(dst);
  hazeTint(dst);
}

const showLatest = () => show(now.dst, now.dst == null
  ? ["NOAA couldn’t be reached when this page was built"]
  : ["Latest ", term("dst", "Dst"), `, ${when.format(new Date(now.time))} UTC`]);
const showPeak = () => show(peak, ["May 2024 peak, 11 May, 02:00 UTC"]);

slider.oninput = () => {
  const dst = slider.value === "0" ? 0 : -slider.value;
  if (dst === peak) showPeak();
  else show(dst, ["Simulated ", term("dst", "Dst")]);
};
$("latest").onclick = showLatest;
$("storm").onclick = showPeak;
for (const id of ["dst", "latest", "storm", "trade"]) $(id).disabled = false;
showLatest();

// The May 2024 replay: the chart draws itself hour by hour, under a sky that follows the observed Dst.
const setMaySky = sky(document.querySelector(".window .aurora"), document.querySelector(".window .stars"), peak, () => 0.68);
const drawMay = stormChart($("may"), results.may, "May 2024", (hour) => {
  const {time, observed} = hour ?? lowest(results.may, "observed");
  const strong = document.createElement("span");
  strong.textContent = level(observed);
  $("mayHour").replaceChildren(`${when.format(new Date(time))} UTC: ${signed(observed)}, `, strong);
  setMaySky(observed);
});
const hourAt = pace(results.may);
player($("mayPlay"), 16, (progress) => drawMay(progress === 1 ? null : hourAt(progress)), "the storm", $("may"));
sunstorm($("sunstorm"), {
  day: await FileAttachment("images/earth-day.jpg").url(),
  night: await FileAttachment("images/earth-night.jpg").url()
});
stormTable($("mayNumbers"), results.may);
for (const [id, name] of [["competition", "storms in the competition’s test data"], ["newer", "storms from 2021 to October 2026"]]) {
  stormDots($(id), results[id], name);
  dotsTable($(`${id}Numbers`), results[id]);
}
errorBars($("errors"), results.errors);
gapChart($("gap"), results.rule);

// The address chooses the view: Earth, the Moon, or one project. The haze hides the switch to a project and back.
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const haze = (v) => ($("haze").style.opacity = v);
const fade = (from, to, ms) => new Promise((done) => {
  const move = $("haze").animate([{opacity: from}, {opacity: to}], {duration: ms, easing: "ease-in-out"});
  move.onfinish = () => (haze(to), done());
});

function swap(project) {
  document.documentElement.dataset.view = project ? "project" : "space";
  for (const p of projects) pageOf(p).hidden = p !== project;
  $(project ? "groundSlot" : "spaceSlot").append(document.querySelector(".weather"));
  scrollTo(0, 0);
  if (project && pageOf(project).contains($("roverDemo")) && !demoReady) {
    demoReady = true;
    roverDemo($("roverDemo"));
  }
}

// Which globe is in front, and what the button on the other one says.
function face(body) {
  document.documentElement.dataset.body = body;
  trade(false);
  const other = bodies[body === "moon" ? "earth" : "moon"];
  Object.assign($("credit"), {href: bodies[body].credit.link, textContent: bodies[body].credit.text});
  $("behind").href = other.link;
  $("behind").setAttribute("aria-label", `Go to ${other.name}`);
  $("behind").firstElementChild.textContent = other.name.replace("the ", "");
}

// On phones the project list sits in the panel at the bottom. On wider screens it sits under the name.
const phone = matchMedia("(max-width: 700px)");
const nav = document.querySelector(".front nav");
// There, tapping the reading makes the storm slider rise into the list's place, and tapping it again shrinks it back.
function trade(open) {
  if (open === $("spaceSlot").classList.contains("trying")) return;
  const parts = [nav, document.querySelector(".scale")];
  const heights = () => parts.map((part) => part.offsetHeight);
  const before = heights();
  for (const part of parts) for (const move of part.getAnimations()) move.cancel();
  $("spaceSlot").classList.toggle("trying", open);
  $("trade").setAttribute("aria-expanded", open);
  if (calm.matches) return;
  heights().forEach((after, i) => {
    if (after === before[i]) return;
    const shared = {visibility: "visible", overflow: "hidden"};
    parts[i].animate([{...shared, height: `${before[i]}px`, opacity: +(after < before[i])},
      {...shared, height: `${after}px`, opacity: +(after > before[i])}], {duration: 350, easing: "ease-in-out"});
  });
}
$("trade").onclick = () => {
  const open = !$("spaceSlot").classList.contains("trying");
  trade(open);
  if (!open) showLatest();
};
const placeNav = () => (phone.matches ? $("reset").after(nav) : document.querySelector(".front").append(nav));
placeNav();

// The views swap at 0.72 of the way down, before the globe gets close enough to look bare.
const SWAP = 0.72;
const cover = (near) => haze(Math.min(1, Math.max(0, (near - 0.5) / (SWAP - 0.5))));
if (globe) globe.onTurn = () => ($("reset").hidden = false);
$("reset").onclick = () => {
  globe.reset();
  $("reset").hidden = true;
};

const old = oldLink(location.hash);
if (old) history.replaceState(null, "", old);

let at = null, moving = false; // at is the address being shown
async function go() {
  const target = addressOf(location.pathname);
  if (moving || target === at) return;
  moving = true;
  document.title = pageAt(target).title;
  const next = projectAt(target), body = bodyAt(target);
  const first = at === null, last = first ? undefined : projectAt(at), from = first ? body : bodyAt(at);
  const flying = globe && !calm.matches && !first;
  const plain = !first && !flying; // no flights: fade out, switch, and fade back in
  if (plain) await fade(0, 1, 250);
  if (last && flying) {
    await fade(0, 1, 500);
    swap();
    globe.show(true, SWAP, from);
    $("reset").hidden = true;
    await globe.fly(0, 2300, (near) => void cover(near));
  }
  if (flying && body !== from) {
    $("reset").hidden = true;
    face(body);
    await globe.swing(body, 2600);
  }
  face(body);
  if (next) {
    if (flying) await globe.fly(1, 2600, (near) => (cover(near), near >= SWAP));
    swap(next);
    globe?.show(false, flying ? 1 : 0, body);
    if (!first) pageOf(next).querySelector(".projectTitle").focus({preventScroll: true});
    if (flying) await fade(1, 0, 800);
  } else if (!flying) {
    swap();
    globe?.show(true, 0, body);
    $("reset").hidden = true;
  }
  if (!next && last) $("projectLinks").children[projects.indexOf(last)].focus({preventScroll: true});
  if (plain) await fade(1, 0, 250);
  at = target;
  moving = false;
  go(); // in case the address changed again during the move
}
window.leaving?.abort();
window.leaving = new AbortController();
addEventListener("popstate", go, {signal: window.leaving.signal});
explainTerms(window.leaving.signal);
// Links between the views change the address without loading a new page, so the camera can fly there.
addEventListener("click", (event) => {
  const link = event.target.closest?.("a[href]");
  if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (link.origin !== location.origin || !paths.includes(addressOf(link.pathname))) return;
  event.preventDefault();
  if (addressOf(link.pathname) !== addressOf(location.pathname)) history.pushState(null, "", link.pathname);
  go();
}, {signal: window.leaving.signal});
phone.addEventListener("change", placeNav, {signal: window.leaving.signal});
go();
```
