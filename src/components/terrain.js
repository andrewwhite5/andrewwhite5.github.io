// Made-up Moon ground, seen from above and from a rover standing on it. Both views come from the same heights.
// Distances are in meters. X runs east and y runs north from the middle of the map.
export const MAP = 2000; // the width of the map
const REACH = 2600, STEP = 6, EYE = 2;
const RAD = Math.PI / 180;
export const SUN = {facing: 71, up: 14}; // in degrees: low in the east-northeast, so shadows are long
const EAST = Math.sin(SUN.facing * RAD), NORTH = Math.cos(SUN.facing * RAD);
const LEVEL = Math.cos(SUN.up * RAD), RISE = Math.sin(SUN.up * RAD);

// A repeatable random number from 0 to 1 for a pair of whole numbers.
const chance = (i, j, k = 0) => {
  let n = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1103515245);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const table = Float32Array.from({length: 4096}, (_, i) => chance(i, 7));
// Smooth bumps between random heights.
function bumps(x, y) {
  const corner = (i, j) => table[(Math.imul(i, 73) + Math.imul(j, 1361)) & 4095];
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (corner(i, j) * (1 - u) + corner(i + 1, j) * u) * (1 - v) + (corner(i, j + 1) * (1 - u) + corner(i + 1, j + 1) * u) * v;
}
const bowl = (d) => (d < 1 ? 0.3 * d * d - 0.24 : d < 2 ? 0.06 * (2 - d) ** 3 : 0); // a crater's shape, for a radius of 1

// Turns any function of x and y into a grid of values that are quick to look up, blended between the grid's points.
const ACROSS = Math.ceil((2 * REACH) / STEP) + 2;
const at = (i) => i * STEP - REACH;
function lookup(grid) {
  const place = (v) => Math.min(ACROSS - 1.001, Math.max(0, (v + REACH) / STEP));
  return (x, y) => {
    const u = place(x), v = place(y), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * ACROSS + i;
    return (grid[k] * (1 - a) + grid[k + 1] * a) * (1 - b) + (grid[k + ACROSS] * (1 - a) + grid[k + ACROSS + 1] * a) * b;
  };
}

// The height of the ground at any spot.
export function moonGround() {
  const sizes = [[900, 60], [410, 24], [190, 9], [87, 3.5], [41, 1.4], [23, 0.7]];
  const hills = [[-520, 640, 260, 150], [760, 260, 200, 105], [-1500, -300, 420, 260], [1500, -1400, 500, 300], [300, 1900, 480, 280]];
  const craters = [[330, -330, 270], [-420, -120, 150], [120, 420, 110], [-640, -680, 190], [720, 760, 160]];
  for (let n = 0; n < 420; n++) craters.push([(chance(n, 1) - 0.5) * 2 * REACH, (chance(n, 2) - 0.5) * 2 * REACH, 13 + 80 * chance(n, 3) ** 5]);
  const grid = new Float32Array(ACROSS * ACROSS);
  for (let j = 0; j < ACROSS; j++) for (let i = 0; i < ACROSS; i++) {
    const x = at(i), y = at(j);
    let h = 0;
    for (const [wide, tall] of sizes) h += tall * bumps(x / wide + 50, y / wide + 50);
    for (const [cx, cy, wide, tall] of hills) {
      const d = ((x - cx) ** 2 + (y - cy) ** 2) / wide ** 2;
      if (d < 9) h += tall * Math.exp(-d) * (0.75 + 0.5 * bumps(x / 130 + 9, y / 130 + 9)); // uneven, so it isn't a smooth cone
    }
    grid[j * ACROSS + i] = h;
  }
  for (const [cx, cy, r] of craters) { // each one only touches the ground near it
    const [left, right, low, high] = [cx - 2 * r, cx + 2 * r, cy - 2 * r, cy + 2 * r].map((v) => Math.min(ACROSS - 1, Math.max(0, Math.round((v + REACH) / STEP))));
    for (let j = low; j <= high; j++) for (let i = left; i <= right; i++) grid[j * ACROSS + i] += r * bowl(Math.hypot(at(i) - cx, at(j) - cy) / r);
  }
  return lookup(grid);
}

// Which ground the sun reaches: 1 in sunlight, 0 in the shadow of higher ground, and in between at a shadow's edge.
// Works from the sunny side across, carrying along how high the shadow reaches.
export function sunlight(height) {
  const grid = new Float32Array(ACROSS * ACROSS), top = new Float32Array(ACROSS * ACROSS);
  const aside = NORTH / EAST, drop = (STEP / EAST) * Math.tan(SUN.up * RAD);
  for (let i = ACROSS - 1; i >= 0; i--) for (let j = 0; j < ACROSS; j++) {
    const k = j * ACROSS + i, h = height(at(i), at(j));
    let shadow = -Infinity;
    if (i < ACROSS - 1) {
      const from = Math.min(ACROSS - 1.001, j + aside), low = Math.floor(from), part = from - low;
      shadow = top[low * ACROSS + i + 1] * (1 - part) + top[(low + 1) * ACROSS + i + 1] * part - drop;
    }
    top[k] = Math.max(h, shadow);
    grid[k] = Math.min(1, Math.max(0, 1 - (shadow - h) / 1.5));
  }
  return lookup(grid);
}

// The spots of ground a rover at x, y can see in one direction, nearest first. Facing is in degrees clockwise from north.
// Slope is how far above (or below) eye level a spot appears.
export function look(height, x, y, facing) {
  const east = Math.sin(facing * RAD), north = Math.cos(facing * RAD);
  const eye = height(x, y) + EYE, seen = [];
  let top = -Infinity;
  for (let far = 3; far < REACH; far *= 1.02) {
    const slope = (height(x + east * far, y + north * far) - eye) / far;
    if (slope > top) seen.push({far, slope: top = slope});
  }
  return seen;
}

// Where things land in the rover's picture. One scale is used both ways, so heights aren't stretched.
export function lens(width, tall, field) {
  const scale = width / (field * RAD); // pixels for each radian
  return {scale, column: (turn) => width / 2 + turn * RAD * scale, row: (slope) => tall * 0.42 - slope * scale};
}

// How bright a spot looks, from 0 to 255. Tilt is how steeply the ground there climbs toward the sun.
const shade = (tilt, steep, sun) => 255 * (1 - Math.exp(-0.05 - 3 * sun * Math.max(0, RISE - tilt * LEVEL) / Math.hypot(steep, 1)));
function slopes(height, x, y) {
  const dx = (height(x + 6, y) - height(x - 6, y)) / 12, dy = (height(x, y + 6) - height(x, y - 6)) / 12;
  return [dx * EAST + dy * NORTH, Math.hypot(dx, dy)];
}

export function drawMap(canvas, height, sun) {
  const size = canvas.width, brush = canvas.getContext("2d"), image = brush.createImageData(size, size);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = ((i + 0.5) / size - 0.5) * MAP, y = (0.5 - (j + 0.5) / size) * MAP, v = shade(...slopes(height, x, y), sun(x, y));
    image.data.set([v, v, v * 0.97, 255], (j * size + i) * 4);
  }
  brush.putImageData(image, 0, 0);
}

// Ground too fine for the map, from lumps the size of a car to pebbles, and small craters. Blur leaves out what's too far away to see.
const FINE = [[11, 0.35], [4.7, 0.15], [1.9, 0.07], [0.8, 0.032], [0.33, 0.013], [0.13, 0.005]];
function fine(x, y, blur) {
  let h = 0;
  for (const [wide, tall] of FINE) {
    const clear = Math.min(1, wide / blur - 1);
    if (clear <= 0) break;
    h += clear * tall * bumps(x / wide + 90, y / wide + 90);
  }
  for (const cell of [17, 5]) {
    if (blur > cell / 4) continue;
    const i = Math.floor(x / cell), j = Math.floor(y / cell), r = cell * (0.05 + 0.11 * chance(i, j, cell));
    const d = Math.hypot(x - cell * (i + 0.5), y - cell * (j + 0.5)) / r;
    if (d < 2.5) h += r * (0.1 * Math.exp(-(((d - 1.1) / 0.45) ** 2)) - 0.22 * Math.exp(-1.6 * d * d)); // worn, so softer than the big ones
  }
  return h;
}

const PATCH = 6; // at most one rock in each square this wide
function rocksNear(x, y) {
  const rocks = [], reach = 20;
  for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
    const a = Math.floor(x / PATCH) + i, b = Math.floor(y / PATCH) + j;
    if (chance(a, b, 1) > 0.6) continue;
    const spot = {x: (a + chance(a, b, 2)) * PATCH, y: (b + chance(a, b, 3)) * PATCH, size: 0.09 + 0.8 * chance(a, b, 4) ** 6, kind: a * 31 + b};
    spot.far = Math.hypot(spot.x - x, spot.y - y);
    if (spot.far > 2.5 + spot.size) rocks.push(spot);
  }
  return rocks.sort((a, b) => b.far - a.far);
}

// What the rover sees: field degrees of the view, with facing in the middle.
export function drawView(canvas, height, sun, x, y, facing, field) {
  const {width, height: tall} = canvas, brush = canvas.getContext("2d"), image = brush.createImageData(width, tall);
  const {scale, column, row} = lens(width, tall, field);
  const eye = height(x, y) + EYE;
  for (let k = 0; k < image.data.length; k += 4) image.data.set([5, 7, 11, 255], k);
  for (let i = 0; i < width; i++) {
    const angle = (facing + ((i + 0.5) / width - 0.5) * field) * RAD, east = Math.sin(angle), north = Math.cos(angle);
    let below = tall, last = null;
    for (const spot of look(height, x, y, angle / RAD)) {
      const above = Math.max(0, Math.round(row(spot.slope)));
      const joined = last && spot.far / last.far < 1.03; // otherwise there's hidden ground between the two
      if (above < below) {
        const px = x + east * spot.far, py = y + north * spot.far;
        const [tilt, steep] = slopes(height, px, py), lit = sun(px, py);
        for (let j = below - 1; j >= above; j--) {
          const slope = (tall * 0.42 - j - 0.5) / scale;
          let far = spot.far;
          if (!last) far = Math.min(far, EYE / Math.max(0.01, -slope));
          else if (joined) {
            const part = Math.min(1, Math.max(0, (slope - last.slope) / (spot.slope - last.slope)));
            far = 1 / ((1 - part) / last.far + part / spot.far);
          }
          const blur = Math.max(far / scale, (far * far) / (EYE * scale) / 3);
          let rough = 0;
          if (blur < FINE[0][0]) {
            const gx = x + east * far, gy = y + north * far, reach = Math.max(0.05, blur / 2);
            rough = (fine(gx + EAST * reach, gy + NORTH * reach, blur) - fine(gx - EAST * reach, gy - NORTH * reach, blur)) / (2 * reach);
          }
          const v = shade(tilt + rough, steep, lit), k = (j * width + i) * 4;
          image.data[k] = image.data[k + 1] = v;
          image.data[k + 2] = v * 0.97;
        }
        below = above;
      }
      last = spot;
    }
  }
  brush.putImageData(image, 0, 0);

  // Rocks, farthest first, each with its shadow on the ground.
  const see = (px, py, up) => {
    const far = Math.max(0.5, Math.hypot(px - x, py - y));
    const turn = ((Math.atan2(px - x, py - y) / RAD - facing + 540) % 360 + 360) % 360 - 180;
    return [column(turn), row((height(px, py) + up - eye) / far)];
  };
  for (const rock of rocksNear(x, y)) {
    const wide = (rock.size / rock.far) * scale, [cx, cy] = see(rock.x, rock.y, 0);
    if (wide < 0.7 || cx < -4 * wide || cx > width + 4 * wide) continue;
    const slope = (height(rock.x, rock.y) + rock.size - eye) / rock.far;
    if (look(height, x, y, Math.atan2(rock.x - x, rock.y - y) / RAD).some((spot) => spot.far < rock.far && spot.slope > slope)) continue;
    const lit = sun(rock.x, rock.y), long = (rock.size * 1.1) / Math.tan(SUN.up * RAD);
    if (lit > 0.3) {
      const edge = [[0, 1], [0.6, 0.75], [1, 0.2], [1, -0.2], [0.6, -0.75], [0, -1]].map(([along, over]) =>
        see(rock.x - EAST * along * long + NORTH * over * rock.size, rock.y - NORTH * along * long - EAST * over * rock.size, 0));
      if (edge.every(([ex]) => Math.abs(ex - cx) < width / 2)) {
        brush.fillStyle = "rgb(8 8 9 / 0.85)";
        brush.beginPath();
        for (const point of edge) brush.lineTo(...point);
        brush.fill();
      }
    }
    // An uneven outline, lit from the sun's side of the picture.
    const toward = Math.sin((SUN.facing * RAD) - Math.atan2(rock.x - x, rock.y - y)), away = -Math.cos((SUN.facing * RAD) - Math.atan2(rock.x - x, rock.y - y));
    const outline = Array.from({length: 9}, (_, n) => {
      const turn = (n / 8) * Math.PI, out = 0.88 + 0.2 * chance(rock.kind, n, 5);
      return [cx - Math.cos(turn) * wide * out, cy + wide * 0.12 - Math.sin(turn) * wide * 0.95 * out];
    });
    const tone = (v) => { const n = Math.round(lit * v + 9); return `rgb(${n} ${n} ${Math.round(n * 0.97)})`; };
    const front = 70 + 70 * away, side = brush.createLinearGradient(cx - wide * toward, cy, cx + wide * toward, cy - wide * 0.7);
    side.addColorStop(0, tone(Math.max(4, front - 65)));
    side.addColorStop(0.45, tone(front));
    side.addColorStop(1, tone(front + 95));
    brush.fillStyle = side;
    brush.beginPath();
    for (const point of outline) brush.lineTo(...point);
    brush.fill();
    if (wide > 5) { // a flat face that catches less light
      brush.fillStyle = "rgb(0 0 0 / 0.22)";
      brush.beginPath();
      for (const point of [outline[toward > 0 ? 1 : 7], outline[4], [cx + wide * 0.15 * toward, cy - wide * 0.3], outline[toward > 0 ? 0 : 8]]) brush.lineTo(...point);
      brush.fill();
    }
  }
}

const NAMES = ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"];

// Fills the demo: a map with a rover that can be moved, and what it sees from there, which can be turned.
// Both work by hand or with the arrow keys.
export function roverDemo(box) {
  const height = moonGround(), sun = sunlight(height);
  const [map, view, dot, cone, compass] = ["map", "view", "rover", "cone", "compass"].map((name) => box.querySelector(`.${name}`));
  const area = map.closest(".area");
  let x = -90, y = -160, facing = -36, waiting = 0, settle = 0;
  drawMap(map, height, sun);
  const names = NAMES.map((name) => Object.assign(document.createElement("span"), {textContent: name}));
  compass.replaceChildren(...names);
  const field = () => (view.clientWidth < 420 ? 100 : 140);
  function draw(width) {
    waiting = 0;
    if (!view.clientWidth) return;
    view.width = width;
    view.height = Math.round((width * view.clientHeight) / view.clientWidth);
    drawView(view, height, sun, x, y, facing, field());
  }
  function update() {
    dot.style.left = cone.style.left = `${(x / MAP + 0.5) * 100}%`;
    dot.style.top = cone.style.top = `${(0.5 - y / MAP) * 100}%`;
    cone.style.setProperty("--field", `${field()}deg`);
    cone.style.setProperty("--from", `${facing - field() / 2}deg`);
    names.forEach((name, i) => {
      const turn = ((i * 45 - facing + 540) % 360 + 360) % 360 - 180, spot = 0.5 + turn / field();
      name.style.left = `${spot * 100}%`;
      name.hidden = spot < 0.08 || spot > 0.92;
    });
    // Coarse while things move, so it keeps up, then sharp.
    waiting ||= requestAnimationFrame(() => draw(400));
    clearTimeout(settle);
    settle = setTimeout(() => {
      draw(view.clientWidth < 420 ? 800 : 1100);
      box.querySelector("#facing").textContent = `Facing ${NAMES[Math.round(facing / 45 + 8) % 8].toLowerCase()}`;
    }, 150);
  }
  function move(toX, toY) {
    [x, y] = [toX, toY].map((v) => Math.min(MAP / 2, Math.max(-MAP / 2, v)));
    update();
  }
  function turn(by) {
    facing = (((facing + by) % 360) + 360) % 360;
    update();
  }
  // The arrow buttons sweep the view around, so it's clear which way it turned.
  let left = 0, last = 0;
  function sweep(now) {
    const step = Math.sign(left) * Math.min(Math.abs(left), Math.min(50, now - last) * 0.09);
    last = now;
    left -= step;
    turn(step);
    if (left) requestAnimationFrame(sweep);
  }
  const press = (by) => () => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return turn(by);
    if (!left) requestAnimationFrame(sweep), (last = performance.now());
    left += by;
  };
  box.querySelector(".left").onclick = press(-45);
  box.querySelector(".right").onclick = press(45);
  const follow = (e) => {
    const r = area.getBoundingClientRect();
    move(((e.clientX - r.left) / r.width - 0.5) * MAP, (0.5 - (e.clientY - r.top) / r.height) * MAP);
  };
  area.onpointerdown = (e) => (area.setPointerCapture(e.pointerId), follow(e));
  area.onpointermove = (e) => area.hasPointerCapture(e.pointerId) && follow(e);
  let from = 0;
  view.onpointerdown = (e) => (view.setPointerCapture(e.pointerId), (from = e.clientX));
  view.onpointermove = (e) => {
    if (!view.hasPointerCapture(e.pointerId)) return;
    turn(((from - e.clientX) / view.clientWidth) * field());
    from = e.clientX;
  };
  const keys = (steps, act) => (e) => {
    if (!steps[e.key]) return;
    e.preventDefault();
    act(steps[e.key]);
  };
  area.onkeydown = keys({ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40]}, ([dx, dy]) => move(x + dx, y + dy));
  view.onkeydown = keys({ArrowLeft: -10, ArrowRight: 10}, turn);
  new ResizeObserver(update).observe(view);
  update();
}
