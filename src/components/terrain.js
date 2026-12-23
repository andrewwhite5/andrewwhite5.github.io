// Made-up Moon ground, seen from above and from a rover standing on it. Both views come from the same heights.
// Distances are in meters. X runs east and y runs north from the middle of the map.
export const MAP = 2000; // the width of the map
const REACH = 2600, STEP = 8, EYE = 2;
const RAD = Math.PI / 180;
const SUN = [0.86, 0.3, 0.42]; // low in the east, so that slopes stand out

// The height of the ground at any spot. Heights are worked out once on a grid and blended between its points.
export function moonGround() {
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const between = (a, b) => a + (b - a) * random();
  // Smooth bumps between random heights, at five sizes from broad swells to small lumps.
  const corners = Float32Array.from({length: 4096}, random);
  const corner = (i, j) => corners[(Math.imul(i, 73) + Math.imul(j, 1361)) & 4095];
  const bumps = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
    return (corner(i, j) * (1 - u) + corner(i + 1, j) * u) * (1 - v) + (corner(i, j + 1) * (1 - u) + corner(i + 1, j + 1) * u) * v;
  };
  const sizes = [[900, 60], [410, 24], [190, 9], [87, 3.5], [41, 1.4]];
  const hills = [[-520, 640, 260, 150], [760, 260, 200, 105], [-1500, -300, 420, 260], [1500, -1400, 500, 300], [300, 1900, 480, 280]];
  const craters = [[330, -330, 270], [-420, -120, 150], [120, 420, 110], [-640, -680, 190], [720, 760, 160]];
  while (craters.length < 130) craters.push([between(-REACH, REACH), between(-REACH, REACH), 14 + 90 * random() ** 4]);

  const across = Math.ceil((2 * REACH) / STEP) + 2, grid = new Float32Array(across * across);
  for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) {
    const x = i * STEP - REACH, y = j * STEP - REACH;
    let h = 0;
    for (const [wide, tall] of sizes) h += tall * bumps(x / wide + 50, y / wide + 50);
    for (const [cx, cy, wide, tall] of hills) h += tall * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / wide ** 2);
    grid[j * across + i] = h;
  }
  for (const [cx, cy, r] of craters) { // each one only touches the ground near it
    const [left, right, low, high] = [cx - 2 * r, cx + 2 * r, cy - 2 * r, cy + 2 * r].map((v) => Math.min(across - 1, Math.max(0, Math.round((v + REACH) / STEP))));
    for (let j = low; j <= high; j++) for (let i = left; i <= right; i++) {
      const d = Math.hypot(i * STEP - REACH - cx, j * STEP - REACH - cy) / r;
      if (d < 2) grid[j * across + i] += r * (d < 1 ? 0.3 * d * d - 0.24 : 0.06 * (2 - d) ** 3);
    }
  }
  return (x, y) => {
    const u = Math.min(across - 2, Math.max(0, (x + REACH) / STEP)), v = Math.min(across - 2, Math.max(0, (y + REACH) / STEP));
    const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * across + i;
    return (grid[k] * (1 - a) + grid[k + 1] * a) * (1 - b) + (grid[k + across] * (1 - a) + grid[k + across + 1] * a) * b;
  };
}

// The spots of ground a rover at x, y can see in one direction, nearest first. Facing is in degrees clockwise from north.
// Slope is how far above (or below) eye level a spot appears.
export function look(height, x, y, facing) {
  const east = Math.sin(facing * RAD), north = Math.cos(facing * RAD);
  const eye = height(x, y) + EYE, seen = [];
  let top = -Infinity;
  for (let far = 3; far < REACH; far *= 1.035) {
    const slope = (height(x + east * far, y + north * far) - eye) / far;
    if (slope > top) seen.push({far, slope: top = slope});
  }
  return seen;
}

// How brightly the sun lights a spot, from 0 to 1.
function light(height, x, y) {
  const dx = (height(x + 6, y) - height(x - 6, y)) / 12, dy = (height(x, y + 6) - height(x, y - 6)) / 12;
  return Math.max(0, (SUN[2] - dx * SUN[0] - dy * SUN[1]) / Math.hypot(dx, dy, 1));
}
const shade = (v) => Math.round(255 * Math.min(1, 0.05 + 1.05 * v));

export function drawMap(canvas, height) {
  const size = canvas.width, brush = canvas.getContext("2d"), image = brush.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const v = shade(light(height, ((i + 0.5) / size - 0.5) * MAP, (0.5 - (j + 0.5) / size) * MAP));
    image.data.set([v, v, v * 0.97, 255], (j * size + i) * 4);
  }
  brush.putImageData(image, 0, 0);
}

// The whole way around, with north in the middle.
export function drawView(canvas, height, x, y) {
  const {width, height: tall} = canvas, brush = canvas.getContext("2d");
  const row = (slope) => Math.round(tall * (0.56 - slope * 1.15));
  brush.fillStyle = "#05070b";
  brush.fillRect(0, 0, width, tall);
  for (let i = 0; i < width; i++) {
    const facing = ((i + 0.5) / width) * 360 - 180;
    let below = tall;
    for (const {far, slope} of look(height, x, y, facing)) {
      const above = Math.max(0, row(slope));
      if (above >= below) continue;
      const v = shade(light(height, x + Math.sin(facing * RAD) * far, y + Math.cos(facing * RAD) * far));
      brush.fillStyle = `rgb(${v} ${v} ${Math.round(v * 0.97)})`;
      brush.fillRect(i, above, 1, below - above);
      below = above;
    }
  }
}

// Fills the demo: a map with a rover that can be moved by hand or with the arrow keys, and what it sees from there.
export function roverDemo(box) {
  const height = moonGround();
  const [map, view, dot] = ["map", "view", "rover"].map((name) => box.querySelector(`.${name}`));
  const area = map.parentElement;
  let x = -90, y = -640;
  drawMap(map, height);
  let waiting = 0;
  function move(toX, toY) {
    [x, y] = [toX, toY].map((v) => Math.min(MAP / 2, Math.max(-MAP / 2, v)));
    dot.style.left = `${(x / MAP + 0.5) * 100}%`;
    dot.style.top = `${(0.5 - y / MAP) * 100}%`;
    waiting ||= requestAnimationFrame(() => {
      waiting = 0;
      drawView(view, height, x, y);
    });
  }
  const follow = (e) => {
    const r = area.getBoundingClientRect();
    move(((e.clientX - r.left) / r.width - 0.5) * MAP, (0.5 - (e.clientY - r.top) / r.height) * MAP);
  };
  area.onpointerdown = (e) => (area.setPointerCapture(e.pointerId), follow(e));
  area.onpointermove = (e) => area.hasPointerCapture(e.pointerId) && follow(e);
  area.onkeydown = (e) => {
    const step = {ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40]}[e.key];
    if (!step) return;
    e.preventDefault();
    move(x + step[0], y + step[1]);
  };
  move(x, y);
}
