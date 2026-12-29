// The backdrop: an aurora whose strength and color follow the Dst index. It is an illustration, not a simulation.
// Storm colors and shapes are based on photos of May 10-11, 2024: magenta and violet above, soft green
// lower down, and broad uneven rays that seem to lean toward a point overhead.
// It draws a small canvas a few times a second and lets the browser scale it up, to stay light on the CPU.
import {strength} from "./dst.js";

const W = 240, H = 135, FRAME_MS = 80;
// How wide each ray is drawn, and how many pixels wide its picture is. Rays start 1 apart, so they overlap.
// The picture is an exact multiple of the ray, so they add up evenly even in browsers that don’t smooth edges, such as on an iPad.
const RAY = 4, STRIP = 4 * RAY;

const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const rgba = (c, a) => `rgba(${c.join(",")},${a})`;

// Smooth, uneven noise from 0 to 1, so the rays don't repeat like a pattern.
const hash = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
const noise = (x) => {
  const i = Math.floor(x), f = x - i;
  return hash(i) + (hash(i + 1) - hash(i)) * f * f * (3 - 2 * f);
};

// Where the three bands sit, as shares of the screen height (0 is the top).
// From the ground, a quiet aurora is a calm arc low in the sky. As a storm grows the aurora comes closer,
// so it climbs toward overhead until it fills the sky down to the trees.
const sway = (s) => (4 + 5 * s) / H, ripple = (s) => (3 + 7 * s) / H;
export const wave = (s) => sway(s) + ripple(s) / 2; // the furthest a band's bottom edge moves up or down
export function bandBase(band, s, treetops) {
  const quiet = treetops - wave(0) - 0.015 * (3 - band);
  return quiet * (1 - s) + (treetops + 0.1 + 0.04 * band) * s;
}
export const bandHeight = (band, s) => (0.15 + 0.77 * s ** 0.7) * (1 - 0.14 * band);

// treetops() gives the height of the treetops, as a share of the screen height.
export function sky(canvas, stars, dst, treetops) {
  // A live edit runs this again on the same canvas, so stop the previous run first.
  canvas.running?.abort();
  const {signal} = (canvas.running = new AbortController());
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  // Two kinds of ray: mostly green, and the tall magenta ones that storms add.
  const strips = [0, 1].map(() => Object.assign(document.createElement("canvas"), {width: STRIP, height: 64}));
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let target = strength(dst), s = target, last = 0;

  function paintStrip(strip, low, mid, top) {
    const g = strip.getContext("2d");
    const fill = g.createLinearGradient(0, 0, 0, 64);
    fill.addColorStop(0, rgba(top, 0));
    fill.addColorStop(0.35, rgba(top, 0.4));
    fill.addColorStop(0.65, rgba(mid, 0.75));
    fill.addColorStop(0.88, rgba(low, 0.7));
    fill.addColorStop(1, rgba(low, 0));
    // Fades out to both sides, so overlapping rays add up evenly. Hard edges left a woven pattern where rays lean.
    const sides = g.createLinearGradient(0, 0, STRIP, 0);
    for (const [at, alpha] of [[0, 0], [0.5, 1], [1, 0]]) sides.addColorStop(at, `rgba(0,0,0,${alpha})`);
    g.globalCompositeOperation = "copy";
    g.fillStyle = fill;
    g.fillRect(0, 0, STRIP, 64);
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = sides;
    g.fillRect(0, 0, STRIP, 64);
  }

  function draw(t) {
    const green = mix([96, 214, 150], [112, 220, 128], s);
    paintStrip(strips[0], green, mix([80, 180, 150], [130, 190, 140], s), mix([60, 120, 150], [150, 70, 150], s));
    paintStrip(strips[1], [104, 176, 112], [236, 84, 170], [126, 44, 150]);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const glow = ctx.createLinearGradient(0, 0, 0, H);
    glow.addColorStop(0, `rgba(74,24,96,${0.6 * s})`);
    glow.addColorStop(0.45, `rgba(128,36,96,${0.5 * s})`);
    glow.addColorStop(0.8, `rgba(48,120,72,${0.6 * s})`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    const trees = treetops();
    for (let c = 0; c < 3; c++) {
      const base = H * bandBase(c, s, trees);
      const tall = H * bandHeight(c, s);
      for (let x = -40; x < W + 40; x++) {
        const u = x / W;
        const y = base + H * sway(s) * Math.sin(u * 5 + c * 2.1 + t * 0.11) + H * ripple(s) * (noise(u * 7 + c * 31 - t * 0.06) - 0.5);
        const ray = 0.35 + 0.4 * noise(u * 17 + c * 57 + t * 0.12) + 0.25 * noise(u * 48 + c * 83 - t * 0.2);
        const fold = noise(u * 3.4 + c * 19 - t * 0.05);
        const h = tall * (0.55 + 0.45 * ray);
        const pink = s * Math.min(1, Math.max(0, 1.9 * noise(u * 4.2 + c * 43 + t * 0.04) - 0.4));
        // Lean each ray toward a point above the screen.
        const lean = (s * (x - W * 0.56)) / (H * 1.9);
        ctx.setTransform(1, 0, lean, 1, x, y);
        const alpha = (0.09 + 0.29 * s ** 0.6) * ray * (0.2 + 0.8 * fold);
        ctx.globalAlpha = alpha * (1 - 0.85 * pink);
        ctx.drawImage(strips[0], -RAY / 2, -h * (1 - 0.35 * s), RAY, h * (1 - 0.35 * s));
        if (pink > 0.02) {
          ctx.globalAlpha = alpha * pink;
          ctx.drawImage(strips[1], -RAY / 2, -h * 1.15, RAY, h * 1.15);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawStars() {
    const w = (stars.width = innerWidth), h = (stars.height = innerHeight);
    const g = stars.getContext("2d");
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < (w * h) / 5200; i++) {
      g.fillStyle = `rgba(236,240,228,${0.15 + 0.6 * random() ** 3})`;
      const r = random() > 0.94 ? 2 : 1;
      g.fillRect(random() * w, random() * h * 0.85, r, r);
    }
  }

  function tick(now) {
    if (signal.aborted || !canvas.isConnected) return;
    requestAnimationFrame(tick);
    if (still.matches || now - last < FRAME_MS || !canvas.clientWidth) return; // no size means hidden
    s += (target - s) * (1 - Math.exp((last - now) / 400));
    last = now;
    draw(now / 1000);
  }

  drawStars();
  addEventListener("resize", drawStars, {signal});
  // With reduced motion the sky is drawn once, so draw it again when it first shows or changes size.
  const shown = new ResizeObserver(() => still.matches && canvas.clientWidth && draw(0));
  shown.observe(canvas);
  signal.addEventListener("abort", () => shown.disconnect());
  draw(0);
  requestAnimationFrame(tick);

  return (next) => {
    target = strength(next);
    if (still.matches) {
      s = target;
      draw(0);
    }
  };
}
