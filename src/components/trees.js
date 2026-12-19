// Two rows of pine treetops along the bottom of the sky. They are drawn to fit the page width, so they never stretch.
const HEIGHT = 190, TALLEST = 134;

// How far down the screen the tallest treetops are before any scrolling, as a share of its height.
export const treetops = (svg) => (svg.getBoundingClientRect().bottom + scrollY - HEIGHT + 178 - TALLEST) / innerHeight;

function random(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

// One pine: uneven branches that widen toward the base, each drooping at its tip.
function pine(x, base, h, next) {
  const tiers = Math.max(6, Math.round(h / 8));
  const half = h * (0.17 + 0.06 * next());
  const top = base - h;
  const side = (dir) => {
    const points = [];
    for (let i = 1; i <= tiers; i++) {
      const k = i / tiers;
      const y = top + h * (0.06 + 0.94 * k);
      const reach = half * k ** 0.85 * (0.72 + 0.4 * next());
      points.push([x + dir * reach, y + h * 0.012], [x + dir * reach * 0.42, y - h * 0.012]);
    }
    return points;
  };
  // Drawn clockwise like the ground, so overlapping shapes add up instead of cutting holes.
  const right = side(1), left = side(-1).reverse();
  return `M${[[x, top], ...right, [x + half * 0.4, base + 60], [x - half * 0.4, base + 60], ...left]
    .map((p) => p.map((v) => v.toFixed(1)).join()).join("L")}Z`;
}

function row(width, seed, {base, low, high, gap, roll}) {
  const next = random(seed);
  const ground = (x) => base + roll * Math.sin(x / 310 + seed) + roll * 0.6 * Math.sin(x / 127 + seed * 2);
  let d = `M0 ${HEIGHT}`;
  for (let x = 0; x <= width + 20; x += 20) d += `L${x} ${ground(x).toFixed(1)}`;
  d += `V${HEIGHT}Z`;
  for (let x = -20; x < width + 20; x += gap * (0.45 + 1.1 * next())) {
    // Mostly middling trees, with a tall one now and then.
    d += pine(x, ground(x) + 6, low + (high - low) * next() ** 1.8, next);
  }
  return d;
}

export function trees(svg) {
  let width = 0;
  const [far, near] = svg.querySelectorAll("path");
  function draw() {
    if (svg.clientWidth === width) return;
    width = svg.clientWidth;
    svg.setAttribute("viewBox", `0 0 ${width} ${HEIGHT}`);
    far.setAttribute("d", row(width, 11, {base: 128, low: 36, high: 78, gap: 8, roll: 7}));
    near.setAttribute("d", row(width, 29, {base: 178, low: 52, high: TALLEST, gap: 15, roll: 5}));
  }
  svg.resizing?.disconnect();
  svg.resizing = new ResizeObserver(draw);
  svg.resizing.observe(svg);
  draw();
}
