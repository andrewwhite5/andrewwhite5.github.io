---
title: Andrew White
---

<div class="sky" aria-hidden="true"><canvas id="stars"></canvas><canvas id="aurora"></canvas></div>
<header class="hero">
<div class="intro">
<h1>Andrew White</h1>
<p>Data projects, with the results up front.</p>
</div>
<section class="weather" aria-label="Space weather">
<p id="reading" aria-live="polite">Loading the latest reading…</p>
<p id="explain">The sky behind this page follows Dst, a measure of how disturbed Earth’s magnetic field is. The further below zero, the stronger the storm. It’s an illustration, not the view from a real place. The storm colors are based on photos from May 2024.</p>
<div class="switch" role="group" aria-label="Choose what the sky shows">
<button id="latest" aria-pressed="true" disabled>Latest reading</button>
<button id="storm" aria-pressed="false" disabled>May 2024 storm</button>
</div>
</section>
<svg class="hills" viewBox="0 0 1200 160" preserveAspectRatio="none" aria-hidden="true"><path class="far" d="M0 92C140 40 250 62 380 84S640 30 800 58s260 48 400 4V160H0Z"/><path class="near" d="M0 128C180 84 330 132 520 122S860 84 1010 108s130 22 190 10V160H0Z"/></svg>
</header>
<main class="ground">
<h2>Projects</h2>
<article class="card">
<div class="finding">
<h3>A prize-winning storm model fell 55 nT short of the May 2024 peak</h3>
<p>I retrained the 2nd place model from NOAA’s MagNet competition and scored it on the 27 big geomagnetic storms from 2021 to October 2026. On average, its one-hour-ahead forecast missed the peak by 27 nT.</p>
<p class="caveat">Simple methods that start from the latest observed Dst were more accurate. The model never sees recent Dst, so the comparison isn’t like for like.</p>
<a class="open" href="https://github.com/andrewwhite5/geomag-storm-forecast">See the geomagnetic storm audit on GitHub</a>
</div>
<figure>
<figcaption>Dst during the May 2024 storm, in nT <span class="key"><i class="observed"></i>Observed</span> <span class="key"><i class="forecast"></i>Forecast one hour ahead</span></figcaption>
<div id="chart"></div>
<details><summary>Show the numbers</summary><div class="scroll"><table><thead><tr><th>Hour (UTC)</th><th>Observed</th><th>Forecast</th></tr></thead><tbody id="numbers"></tbody></table></div></details>
</figure>
</article>
<footer>
<p>Dst comes from the <a href="https://wdc.kugi.kyoto-u.ac.jp/wdc/Sec3.html">WDC for Geomagnetism, Kyoto</a>. The latest reading is taken from <a href="https://services.swpc.noaa.gov/products/kyoto-dst.json">NOAA’s copy of the Kyoto feed</a>, and the May 2024 values are provisional. The forecast line is the average of five training runs.</p>
</footer>
</main>

```js
import {sky, level} from "./components/sky.js";
import {stormChart, stormTable} from "./components/stormChart.js";

const now = await FileAttachment("data/space-weather.json").json();
const may = await FileAttachment("data/may-2024.json").json();

const $ = (id) => document.getElementById(id);
const when = new Intl.DateTimeFormat("en-GB", {day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC"});
const peak = Math.min(...may.map((d) => d.observed));
const setSky = sky($("aurora"), $("stars"), now.dst);
const signed = (v) => `${v < 0 ? "−" : ""}${Math.abs(v)} nT`;

function show(storm) {
  $("latest").setAttribute("aria-pressed", !storm);
  $("storm").setAttribute("aria-pressed", storm);
  const dst = storm ? peak : now.dst;
  const strong = document.createElement("strong");
  strong.textContent = dst == null ? "No reading" : `${signed(dst)}, ${level(dst)}`;
  const time = document.createElement("span");
  time.textContent = storm
    ? "Dst at the storm’s peak, 11 May 2024, 02:00 UTC"
    : dst == null ? "NOAA couldn’t be reached when this page was built" : `Dst on ${when.format(new Date(now.time))} UTC`;
  $("reading").replaceChildren(strong, time);
  setSky(dst);
}

$("latest").onclick = () => show(false);
$("storm").onclick = () => show(true);
for (const id of ["latest", "storm"]) $(id).disabled = false;
show(false);
stormChart($("chart"), may);
stormTable($("numbers"), may);
```
