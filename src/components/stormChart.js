// Observed Dst against two models' forecasts for one storm, with a crosshair readout (pointer or arrow keys).
// It returns a function that draws the storm only up to a given hour, for the replay. onHour hears which hour is shown, or null for all.
import {lowest} from "./storms.js";
import {el, fillTable, mount, nT} from "./svg.js";

const LINES = {observed: "observed", first: "1st place", second: "2nd place"};
const KEYS = Object.keys(LINES);
const day = new Intl.DateTimeFormat("en-GB", {day: "numeric", month: "short", timeZone: "UTC"});
const hour = new Intl.DateTimeFormat("en-GB", {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC"});

export function stormChart(root, rows, name, onHour = () => {}) {
  const data = rows.map((d) => ({...d, t: new Date(d.time)}));
  const peaks = Object.fromEntries(KEYS.map((key) => [key, lowest(data, key)]));
  const bottom = peaks.observed.observed - 84; // room for the label under the peak
  const svg = el("svg", {
    tabindex: 0, role: "img",
    "aria-label": `Line chart of the ${name} storm. Observed Dst fell to ${nT(peaks.observed.observed)} nT. The 1st place forecast reached ${nT(peaks.first.first)} nT and 2nd place ${nT(peaks.second.second)} nT.`
  });
  let picked = null, until = null;

  function draw() {
    const w = svg.clientWidth, h = svg.clientHeight;
    if (!w) return;
    const m = {top: 12, right: 12, bottom: 28, left: 44};
    const t0 = +data[0].t, t1 = +data.at(-1).t;
    const x = (t) => m.left + ((t - t0) / (t1 - t0)) * (w - m.left - m.right);
    const y = (v) => m.top + ((100 - v) / (100 - bottom)) * (h - m.top - m.bottom);
    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    for (let v = 100; v >= bottom; v -= 100) {
      svg.append(el("line", {class: v ? "grid" : "axis", x1: m.left, x2: w - m.right, y1: y(v), y2: y(v)}));
      svg.append(el("text", {x: m.left - 8, y: y(v) + 4, "text-anchor": "end"}, nT(v)));
    }
    for (const d of data) {
      if (d.t.getUTCHours() || x(d.t) > w - 36) continue;
      svg.append(el("text", {x: x(d.t), y: h - 8, "text-anchor": "middle"}, day.format(d.t)));
    }
    const floor = Math.floor(until ?? 0), part = (until ?? 0) - floor;
    const head = (key) => data[floor][key] + ((data[floor + 1] ?? data[floor])[key] - data[floor][key]) * part;
    const lines = until == null ? data : [...data.slice(0, floor + 1), {t: +data[floor].t + part * 3.6e6, ...Object.fromEntries(KEYS.map((key) => [key, head(key)]))}];
    for (const key of KEYS) {
      const path = lines.map((d, i) => `${i ? "L" : "M"}${x(d.t).toFixed(1)},${y(d[key]).toFixed(1)}`).join("");
      svg.append(el("path", {class: `line ${key}`, d: path}));
    }
    if (until != null) {
      for (const key of KEYS) svg.append(el("circle", {class: `dot ${key}`, cx: x(lines.at(-1).t), cy: y(head(key)), r: 6}));
      return tell(data[floor]);
    }
    for (const key of KEYS) {
      const p = peaks[key];
      svg.append(el("circle", {class: `dot ${key}`, cx: x(p.t), cy: y(p[key]), r: 5}));
    }
    const o = peaks.observed;
    svg.append(el("text", {class: "label", x: x(o.t), y: y(o.observed) + 24, "text-anchor": "middle"}, `${nT(o.observed)} observed`));
    // Both forecast labels sit to the right, where the lines have climbed clear, and never overlap.
    const after = Math.max(peaks.first.t, peaks.second.t) + 12 * 3.6e6;
    let above = -Infinity;
    for (const key of ["first", "second"].sort((i, j) => peaks[j][j] - peaks[i][i])) {
      above = Math.max(y(peaks[key][key]) + 16, above + 20);
      svg.append(el("text", {class: "label", x: x(after), y: above}, `${nT(peaks[key][key])} ${LINES[key]}`));
    }
    if (picked != null) {
      const d = data[picked];
      svg.append(el("line", {class: "cross", x1: x(d.t), x2: x(d.t), y1: m.top, y2: h - m.bottom}));
      for (const key of KEYS) svg.append(el("circle", {class: `dot ${key}`, cx: x(d.t), cy: y(d[key]), r: 4}));
    }
    tell(picked == null ? null : data[picked]);
  }

  let told;
  function tell(at) {
    if (at === told) return;
    told = at;
    onHour(at);
    // A screen reader would otherwise read out every hour of the replay.
    readout.setAttribute("aria-live", until == null ? "polite" : "off");
    readout.textContent = at
      ? `${hour.format(at.t)} UTC: ${KEYS.map((key) => `${LINES[key]} ${nT(at[key])}`).join(", ")} nT`
      : "Move across the chart to read each hour.";
  }

  const readout = mount(root, svg, draw);

  function pick(i) {
    if (until != null) return;
    picked = i == null ? null : Math.max(0, Math.min(data.length - 1, i));
    draw();
  }
  svg.addEventListener("pointermove", (e) => {
    const box = svg.getBoundingClientRect();
    pick(Math.round(((e.clientX - box.left - 44) / (box.width - 56)) * (data.length - 1)));
  });
  svg.addEventListener("pointerleave", () => pick(null));
  svg.addEventListener("blur", () => pick(null));
  svg.addEventListener("keydown", (e) => {
    const step = {ArrowLeft: -1, ArrowRight: 1}[e.key];
    if (!step) return;
    e.preventDefault();
    pick((picked ?? data.indexOf(peaks.observed)) + step);
  });

  return (hours) => {
    until = hours;
    picked = null;
    draw();
  };
}

export const stormTable = (body, rows) => fillTable(body, rows
  .map((d) => [hour.format(new Date(d.time)), ...KEYS.map((key) => nT(d[key]))]));
