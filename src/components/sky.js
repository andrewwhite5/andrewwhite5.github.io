// The backdrop: an aurora whose strength and color follow the Dst index.
// It draws a small canvas a few times a second and lets the browser scale it up, to stay light on the CPU.
const W = 240, H = 135, FRAME_MS = 80;

export function level(dst) {
  if (dst > -30) return "quiet";
  if (dst > -50) return "weak storm";
  if (dst > -100) return "moderate storm";
  return "intense storm";
}

const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const rgba = (c, a) => `rgba(${c.join(",")},${a})`;

export function sky(canvas, stars, dst) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const strip = document.createElement("canvas");
  strip.width = 1;
  strip.height = 64;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let target = strength(dst), s = target, last = 0;

  function strength(v) {
    return Math.min(1, Math.max(0, -(v ?? 0) / 260));
  }

  function paintStrip() {
    const g = strip.getContext("2d");
    const top = mix([60, 120, 150], [214, 28, 62], Math.min(1, s * 1.5));
    const low = mix([96, 214, 150], [255, 120, 96], s * 0.8);
    const fill = g.createLinearGradient(0, 0, 0, 64);
    fill.addColorStop(0, rgba(top, 0));
    fill.addColorStop(0.45, rgba(top, 0.45));
    fill.addColorStop(0.86, rgba(low, 0.9));
    fill.addColorStop(1, rgba(low, 0));
    g.clearRect(0, 0, 1, 64);
    g.fillStyle = fill;
    g.fillRect(0, 0, 1, 64);
  }

  function draw(t) {
    paintStrip();
    ctx.clearRect(0, 0, W, H);
    const glow = ctx.createLinearGradient(0, 0, 0, H);
    glow.addColorStop(0, `rgba(150,16,48,${0.5 * s})`);
    glow.addColorStop(1, `rgba(220,60,60,${0.18 * s})`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    for (let c = 0; c < 3; c++) {
      const base = H * (0.66 + 0.07 * c + 0.1 * s);
      const tall = H * (0.3 + 0.45 * s) * (1 - 0.14 * c);
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const y = base + 9 * Math.sin(u * 5 + c * 2.1 + t * 0.11) + 5 * Math.sin(u * 13 - t * 0.17 + c);
        const ray = 0.55 + 0.25 * Math.sin(u * 46 + c * 9 + t * 0.5) + 0.2 * Math.sin(u * 91 - t * 0.33);
        const fold = 0.5 + 0.5 * Math.sin(u * 6.5 + c * 1.9 - t * 0.09);
        const h = tall * (0.7 + 0.3 * ray);
        ctx.globalAlpha = (0.3 + 0.5 * s) * ray * (0.25 + 0.75 * fold);
        ctx.drawImage(strip, x, y - h, 1, h);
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
    if (!canvas.isConnected) return;
    requestAnimationFrame(tick);
    if (still.matches || now - last < FRAME_MS) return;
    last = now;
    s += (target - s) * 0.08;
    draw(now / 1000);
  }

  drawStars();
  addEventListener("resize", drawStars);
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
