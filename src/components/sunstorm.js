// How a geomagnetic storm happens, in four scenes: a cloud leaves the Sun, passes a satellite, flows around Earth's magnetic
// field, and leaves some of its particles trapped there. A camera moves between them, and visitors choose when.
// It is an illustration. Sizes, distances, and times are not to scale.
import {Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, TextureLoader, Vector2, Vector3, WebGLRenderer} from "three";
import {auroraEdge, FULL_STORM} from "./dst.js";

// Places along the line from the Sun to Earth. The Sun's radius is 1.
export const SATELLITE = 8, EARTH = 13;
const EARTH_SIZE = 0.22, MOVE = 1.8; // MOVE is how long the camera takes between scenes, in seconds
const TALL = [1.75, 1.15, 2, 1.02]; // how much each scene shows from top to bottom
export const SCENES = TALL.length;

const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const mix = (a, b, k) => a + (b - a) * k;

// Where the camera looks in a scene. Shape is the picture's width divided by its height.
export function camera(scene, shape) {
  const tall = TALL[scene] * (shape < 1.6 ? [1, 1, 1.25, 1.3][scene] : 1), wide = tall * shape;
  return {tall, x: [Math.max(wide / 2 - 0.3, 1.45), SATELLITE, EARTH, EARTH][scene]};
}

// What is happening some seconds into a scene. Front is how far the cloud has reached. Trapped is the age of the storm, in seconds.
export function moment(scene, t, shape) {
  const {tall, x} = camera(scene, shape), wide = tall * shape, nose = EARTH - 3 * EARTH_SIZE;
  if (scene === 0) return {front: mix(1, x + 0.3 * wide, 1 - Math.exp(-Math.max(0, t - 1.1) / 2.2)), cloud: 1, flare: Math.exp(-(((t - 1.3) / 0.6) ** 2)), signal: 0, storm: 0, aurora: 0, trapped: 0};
  if (scene === 1) {
    const front = x - 0.6 * wide + Math.min(t * 0.2, 1.8) * wide;
    return {front, cloud: 1, flare: 0, signal: Math.max(0, t - 3.4), storm: 0, aurora: 0, trapped: 0};
  }
  const lands = 2.2; // seconds until the cloud reaches Earth's field
  if (scene === 2) {
    const from = nose - 0.35 * wide - 0.2, front = Math.min(from + (t / lands) * (nose - from), nose + 1.1 * wide);
    return {front, cloud: 1, flare: 0, signal: 0, storm: ease((t - lands) / 1.8), aurora: 0.25 * ease((t - 4) / 4), trapped: Math.max(0, t - lands - 0.4)};
  }
  return {front: nose + 1.1 * wide, cloud: 1 - 0.75 * ease(t / 3), flare: 0, signal: 0, storm: 1, aurora: 0.25 + 0.75 * ease((t - 1) / 4), trapped: 9 + t};
}

// One line of Earth's magnetic field, in Earth radii. Side is -1 toward the Sun and 1 away from it.
// The solar wind flattens the near side and draws out the far side, and a storm does more of both.
export function fieldLine(shell, side, storm) {
  const from = Math.asin(Math.sqrt(1 / shell)), points = [];
  const pull = side < 0 ? 0.9 - 0.42 * storm : 1.45 + 0.9 * storm;
  for (let i = 0; i <= 40; i++) {
    const angle = from + ((Math.PI - 2 * from) * i) / 40, r = shell * Math.sin(angle) ** 2;
    const x = r * Math.sin(angle), out = Math.max(0, 1 - 1 / r);
    points.push([side * x * (1 + (pull - 1) * out), -r * Math.cos(angle)]);
  }
  return points;
}

const curve = (a, b, c, d, k) => a * (1 - k) ** 3 + 3 * b * k * (1 - k) ** 2 + 3 * c * k * k * (1 - k) + d * k ** 3;
const TILT = 0.35; // how far the globe leans toward the viewer
const OVER = 1.9, DOWN = 1.3, INWARD = 0.9, LAP = 5; // seconds for each part of a particle's trip

// Where a particle that gets in is, in Earth radii, some seconds after it enters. Y points down, as on the canvas.
// It crosses over a pole into the long tail, then heads back to Earth. Some of them join the ring that circles Earth
// westward, which is what lowers Dst. The rest follow the field down to the aurora, and then the next one sets off.
export function inside({pole, size, speed, ring, lane = 1}, seconds, {nose, tail}) {
  const far = tail * (1.6 - 0.6 * lane), drop = 0.9 * (lane - 0.75); // each turns back at its own spot in the tail
  let t = seconds * speed;
  if (!ring) t %= OVER + DOWN;
  if (t < OVER) {
    const k = t / OVER;
    return {x: curve(-nose, -nose, far * 0.5, far, k), y: pole * curve(0.1 * lane, 2.3 * lane, 2.4 * lane, drop, k), front: true};
  }
  t -= OVER;
  if (!ring) {
    const k = (t / DOWN) ** 1.3;
    return {x: curve(far, far * 0.7, 1.5, 0.5, k), y: pole * curve(drop, 0.5 * lane, 1.7 * lane, 0.8, k), front: true};
  }
  const orbit = Math.min(size, tail * 0.85);
  if (t < INWARD) return {x: far + (orbit - far) * ease(t / INWARD), y: pole * drop * (1 - t / INWARD), front: true};
  const angle = ((t - INWARD) / LAP) * 2 * Math.PI;
  return {x: orbit * Math.cos(angle), y: orbit * Math.sin(angle) * Math.sin(TILT), front: Math.sin(angle) >= 0};
}

function random(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

// The Sun, the cloud, and Earth.
const PICTURE = `
  precision highp float;
  varying vec2 at;
  uniform vec3 view; // the middle of the picture, across and up, and how much it shows from top to bottom
  uniform float shape, time, front, cloud, flare, aurora, edge, nose, turn;
  uniform sampler2D day, night;
  float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  const mat3 TWIST = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64); // turns each layer, so the grid doesn't show
  float fbm(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = TWIST * p * 2.03 + 11.3; a *= 0.5; } return v; }
  float wisps(vec3 p) { float v = 0.0, a = 0.55; for (int i = 0; i < 5; i++) { v += a * pow(1.0 - abs(2.0 * noise(p) - 1.0), 2.5); p = TWIST * p * 2.1 + 7.7; a *= 0.5; } return v; }
  vec3 heat(float v) { return vec3(1.0, 0.42, 0.12) * v + vec3(0.6, 0.55, 0.25) * v * v + vec3(0.2, 0.3, 0.4) * v * v * v; }

  void main() {
    float px = view.z / 700.0;
    vec2 p = view.xy + (at - 0.5) * vec2(shape, 1.0) * view.z;
    vec3 color = vec3(0.018, 0.026, 0.042);
    float r = length(p);

    // The Sun
    if (r < 3.5) {
      float angle = atan(p.y, p.x), spot = exp(-dot(p - vec2(0.9, 0.04), p - vec2(0.9, 0.04)) * 22.0);
      float rays = fbm(vec3(cos(angle) * 5.0, sin(angle) * 5.0, r * 0.7 - time * 0.06));
      float outside = max(0.0, r - 1.0);
      vec3 corona = vec3(1.0, 0.45, 0.14) * (exp(-outside * 3.4) * (0.25 + 0.9 * rays) * 0.75 + exp(-outside * 16.0) * 0.6);
      float up = sqrt(max(0.0, 1.0 - r * r));
      vec3 n = vec3(p, up);
      float boil = fbm(n * 7.0 + vec3(0.0, 0.0, time * 0.07)), fine = wisps(n * 9.0 + boil * 2.5 + vec3(time * 0.03));
      float glow = clamp(1.5 * boil - 0.35 + 0.55 * fine, 0.0, 1.3);
      vec3 face = mix(vec3(0.78, 0.2, 0.03), vec3(1.25, 0.8, 0.3), glow) * (0.5 + 0.65 * pow(up, 0.5)) + vec3(1.0, 0.8, 0.5) * spot * (0.35 + 1.3 * flare);
      color += mix(face, corona + vec3(1.0, 0.7, 0.4) * spot * flare, smoothstep(1.0 - px, 1.0 + px, r));
    }

    // The cloud: a bubble that grows from the Sun, with a bright front and loose wisps inside. It parts around Earth's field.
    vec2 rel = (p - vec2(${EARTH}.0, 0.0)) / ${EARTH_SIZE};
    float side = length(vec2(rel.x, rel.y * (2.2 + 0.12 * max(rel.x, 0.0)))), part = (side - rel.x) / (2.0 * nose);
    float clear = smoothstep(1.0, 1.1, part);
    if (cloud > 0.0 && front > 1.01 && clear > 0.0) {
      vec2 flow = p;
      flow.y *= sqrt(max(0.0, 1.0 - 1.0 / max(part, 1.0)));
      float size = front - 0.75;
      vec2 q = (p - vec2(0.75, 0.0)) / size;
      vec3 drift = vec3(flow * 2.4 - vec2(time * 0.42, 0.0), time * 0.09);
      float warp = fbm(drift * 0.8);
      float e = length((q - vec2(0.5, 0.0)) / vec2(0.5, 0.47)) + (warp - 0.5) * min(0.5, 0.9 / size);
      float body = smoothstep(1.0, 1.0 - 0.35 / max(1.0, size), e);
      float skin = exp(-pow((1.0 - e) * size * 0.5 / 0.13 - 1.0, 2.0)) * smoothstep(-0.2, 0.5, q.x);
      float inner = wisps(drift + vec3(warp * 1.6)), young = exp(-(size - 0.3) * 0.5);
      float v = body * (0.1 + 0.62 * inner * inner + 0.5 * young) + skin * (0.3 + 0.7 * inner);
      v *= 1.0 + 1.1 * exp(-(part - 1.0) * 5.0) * step(9.0, p.x);
      color += heat(v * 0.72) * cloud * clear * smoothstep(0.93, 1.0, r);
    }

    // Earth, lit from the Sun's side, with its lights and aurora
    float d = length(rel), px2 = px / ${EARTH_SIZE};
    if (d < 1.6) {
      vec3 n = vec3(rel, sqrt(max(0.0, 1.0 - d * d)));
      float up = n.y * ${Math.cos(TILT).toFixed(4)} + n.z * ${Math.sin(TILT).toFixed(4)}, ahead = n.z * ${Math.cos(TILT).toFixed(4)} - n.y * ${Math.sin(TILT).toFixed(4)};
      float lon = atan(n.x, ahead), lat = asin(clamp(up, -1.0, 1.0));
      vec2 uv = vec2(fract((lon + turn) / 6.28319 + 0.5), lat / 3.14159 + 0.5);
      float sun = dot(n, normalize(vec3(-0.8, 0.12, 0.42))), lit = smoothstep(-0.12, 0.35, sun);
      vec3 ground = texture2D(day, uv).rgb * (0.03 + 1.15 * lit * max(0.25, sun)) + pow(texture2D(night, uv).rgb, vec3(1.3)) * vec3(1.2, 1.0, 0.75) * (1.0 - lit);
      ground += vec3(0.2, 0.42, 0.85) * pow(1.0 - n.z, 3.0) * (0.12 + 0.8 * lit);
      float wide = 2.5 + 4.5 * aurora, away = (abs(degrees(lat)) - edge - wide) / wide;
      float curtain = 0.55 + 0.75 * noise(vec3(lon * 9.0, lat * 3.0, time * 0.5)) * noise(vec3(lon * 31.0, 0.0, time * 0.8)) * 1.6;
      float bright = exp(-away * away) * (0.4 + 0.75 * aurora) * curtain * (1.15 - 0.75 * lit) * smoothstep(0.0, 0.25, n.z);
      ground += mix(vec3(0.25, 1.0, 0.55), vec3(1.0, 0.3, 0.68), aurora * clamp(0.35 - away / 1.6, 0.0, 1.0)) * bright;
      vec3 air = color + vec3(0.2, 0.45, 0.95) * exp(-max(0.0, d - 1.0) * 13.0) * (0.12 + 0.5 * smoothstep(0.3, -0.9, rel.x / max(d, 0.01)));
      color = mix(ground, air, smoothstep(1.0 - px2, 1.0 + px2, d));
    }
    color = color / (1.0 + 0.28 * color) * (0.18 + 0.82 * smoothstep(0.0, 0.36, at.y)); // darker behind the caption
    gl_FragColor = vec4(clamp(color + (hash(vec3(at * 917.0, time)) - 0.5) / 160.0, 0.0, 1.0), 1.0);
  }`;

function painter(canvas, photos) {
  const renderer = new WebGLRenderer({canvas, powerPreference: "low-power"});
  const load = (url) => new TextureLoader().load(url, (map) => ((map.colorSpace = NoColorSpace), (map.needsUpdate = true)));
  const uniforms = {view: {value: new Vector3()}, day: {value: load(photos.day)}, night: {value: load(photos.night)}};
  for (const name of ["shape", "time", "front", "cloud", "flare", "aurora", "edge", "nose", "turn"]) uniforms[name] = {value: 0};
  const world = new Scene(), lens = new OrthographicCamera(-1, 1, 1, -1, 0, 1), size = new Vector2();
  world.add(new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, fragmentShader: PICTURE,
    vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }"
  })));
  return (w, h, view, values) => {
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
    if (renderer.getSize(size).x !== w || size.y !== h) renderer.setSize(w, h, false);
    uniforms.view.value.set(view.x, 0, view.tall);
    for (const [name, value] of Object.entries(values)) uniforms[name].value = value;
    renderer.render(world, lens);
  };
}

// The satellite, drawn around 0, 0. Size is its width with the panels out.
function satellite(g, size) {
  const u = size / 10;
  g.fillStyle = "#9aa4a0";
  g.fillRect(-3.6 * u, -0.12 * u, 7.2 * u, 0.24 * u);
  for (const side of [-1, 1]) {
    const x = side < 0 ? -5 * u : 1.6 * u, blue = g.createLinearGradient(x, -u, x + 3.4 * u, u);
    blue.addColorStop(0, "#4d7fc0");
    blue.addColorStop(1, "#182f5c");
    g.fillStyle = blue;
    g.fillRect(x, -0.95 * u, 3.4 * u, 1.9 * u);
    g.strokeStyle = "rgba(190,214,240,0.45)";
    g.lineWidth = Math.max(0.5, 0.05 * u);
    g.beginPath();
    for (let i = 0; i <= 4; i++) g.moveTo(x + 0.85 * u * i, -0.95 * u), g.lineTo(x + 0.85 * u * i, 0.95 * u);
    g.moveTo(x, 0), g.lineTo(x + 3.4 * u, 0);
    g.stroke();
  }
  const gold = g.createLinearGradient(-u, 0, u, 0);
  gold.addColorStop(0, "#ffe2a0");
  gold.addColorStop(0.5, "#c08a3c");
  gold.addColorStop(1, "#4f3415");
  g.fillStyle = gold;
  g.fillRect(-1.05 * u, -1.25 * u, 2.1 * u, 2.5 * u);
  g.fillStyle = "#e6ebdf";
  g.beginPath();
  g.ellipse(1.25 * u, -1.5 * u, 0.35 * u, 0.85 * u, 0.5, 0, 7);
  g.fill();
}

const NEXT = "M9 5l7 7-7 7", AGAIN = "M4 4v6h6M4.6 10A8 8 0 1 1 4 14";

export function sunstorm(root, photos) {
  const [glass, sheet] = root.querySelectorAll("canvas"), g = sheet.getContext("2d");
  const caption = root.querySelector(".caption"), steps = [...root.querySelectorAll("li")];
  const back = root.querySelector(".left"), next = root.querySelector(".right");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const dice = random(11);
  const stars = Array.from({length: 150}, () => [dice(), dice(), 0.15 + 0.6 * dice() ** 3, 0.2 + 0.8 * dice()]);
  const caught = Array.from({length: 170}, (_, i) => ({ring: i % 5 < 3, pole: dice() < 0.5 ? -1 : 1, size: 2 + 1.2 * dice(), speed: 0.7 + 0.25 * dice(), wait: dice() * 6, lane: 0.85 + 0.35 * dice()}));
  let paint = null, scene = 0, t = 0, clock = 0, from = null, shown = null, visible = false, frame = 0, last = 0;

  function draw() {
    const w = sheet.clientWidth, h = sheet.clientHeight, sharp = Math.min(2, devicePixelRatio);
    if (!w) return;
    if (sheet.width !== Math.round(w * sharp) || sheet.height !== Math.round(h * sharp)) {
      sheet.width = Math.round(w * sharp);
      sheet.height = Math.round(h * sharp);
    }
    const shape = w / h, now = {...camera(scene, shape), ...moment(scene, t, shape)};
    if (from) { // on the way from the last scene
      const k = ease(t / MOVE);
      for (const key of Object.keys(now)) if (key !== "signal") now[key] = mix(from[key], now[key], k);
      now.tall = Math.exp(mix(Math.log(from.tall), Math.log(camera(scene, shape).tall), k));
      if (k === 1) from = null;
    }
    shown = now;
    const {x, tall, front, cloud, flare, signal, storm, aurora, trapped} = now;
    const scale = h / tall, across = (v) => w / 2 + (v - x) * scale, mid = h / 2;
    const R = EARTH_SIZE * scale, ex = across(EARTH), nose = Math.abs(fieldLine(4.4, -1, storm)[20][0]);
    paint?.(w, h, {x, tall}, {shape, time: clock, front, cloud, flare, aurora, edge: auroraEdge(-FULL_STORM * aurora), nose: nose + 0.15, turn: -1.66 + 0.3 * Math.sin(clock * 0.05)});

    g.setTransform(sharp, 0, 0, sharp, 0, 0);
    g.clearRect(0, 0, w, h);
    const sun = across(0), offEarth = (sx, sy) => Math.hypot(sx - ex, sy - mid) > R * 1.05;
    for (const [sx, sy, a, near] of stars) {
      const px = ((((sx - x * 0.03 * near) % 1) + 1) % 1) * w, py = sy * h;
      if (Math.hypot(px - sun, py - mid) < scale * 1.15 || !offEarth(px, py)) continue;
      g.fillStyle = `rgba(236,240,228,${a})`;
      g.fillRect(px, py, 1.2, 1.2);
    }

    if (ex - R * 6 < w) {
      // Earth's magnetic field, warmer in color while it is disturbed
      const beyond = () => { // everything but Earth's face
        g.beginPath();
        g.rect(0, 0, w, h);
        g.arc(ex, mid, R * 0.99, 0, 7);
        g.clip("evenodd");
      };
      g.save();
      beyond();
      g.globalCompositeOperation = "lighter";
      const cool = [90, 160, 235], warm = [226, 110, 190], tint = cool.map((v, i) => Math.round(mix(v, warm[i], storm))).join();
      for (const shell of [1.7, 2.4, 3.3, 4.4]) for (const side of [-1, 1]) {
        g.beginPath();
        for (const [fx, fy] of fieldLine(shell, side, storm)) g.lineTo(ex + fx * R, mid + fy * R);
        for (const [wide, a] of [[5, 0.1], [1.4, 0.62 - 0.09 * shell]]) {
          g.lineWidth = wide;
          g.strokeStyle = `rgba(${tint},${a})`;
          g.stroke();
        }
      }
      g.restore();

      // The particles that get in
      const room = {nose, tail: Math.min(4.4, ((w - ex) / R) * 0.9)};
      const show = (front) => {
        g.save();
        if (!front) beyond();
        g.globalCompositeOperation = "lighter";
        g.lineCap = "round";
        for (const bit of caught) {
          const age = trapped - bit.wait;
          if (age <= 0) continue;
          const spot = inside(bit, age, room);
          if (spot.front !== front) continue;
          let to = spot;
          for (let i = 1; i <= 6; i++) { // a trail that fades out
            const old = inside(bit, Math.max(0, age - i * 0.035), room);
            if (Math.hypot(old.x - to.x, old.y - to.y) > 0.8) break; // it has just set off again
            g.strokeStyle = `rgba(255,190,110,${0.55 * (1 - i / 7)})`;
            g.lineWidth = Math.max(1, R * 0.03 * (1 - i / 9));
            g.beginPath();
            g.moveTo(ex + to.x * R, mid + to.y * R);
            g.lineTo(ex + old.x * R, mid + old.y * R);
            g.stroke();
            to = old;
          }
          for (const [size, a] of [[0.07, 0.07], [0.045, 0.13], [0.02, 0.95]]) {
            g.fillStyle = `rgba(255,228,176,${a})`;
            g.beginPath();
            g.arc(ex + spot.x * R, mid + spot.y * R, Math.max(size * 40, R * size), 0, 7);
            g.fill();
          }
        }
        g.restore();
      };
      show(false);
      show(true);
    }

    // The satellite, sending its readings to Earth
    const sat = across(SATELLITE);
    if (sat > -h && sat < w + h) {
      const size = 0.27 * scale;
      for (let i = 0; signal > 0 && i < 3; i++) {
        const k = ((signal / 2.1 + i / 3) % 1), begun = signal / 2.1 >= k;
        if (!begun) continue;
        g.strokeStyle = `rgba(238,242,230,${0.85 * (1 - k) * clamp(k * 6)})`;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(sat + size * 0.12, mid - size * 0.12, size * (0.25 + 1.5 * k), -0.5, 0.5);
        g.stroke();
      }
      g.save();
      g.translate(sat, mid + Math.sin(clock * 0.8) * size * 0.02);
      g.rotate(-0.16);
      satellite(g, size);
      g.restore();
    }

    g.font = '600 14px "Instrument Sans", "Segoe UI", sans-serif';
    g.textAlign = "center";
    g.lineWidth = 4;
    g.strokeStyle = "rgba(5,7,11,0.75)";
    g.fillStyle = "#eef2e6";
    if (scene === 1) label("Satellite", sat, mid + 0.17 * scale + 14);
    if (scene === 2) label("Earth", ex, mid + R + 24);
  }
  function label(name, x, y) {
    g.globalAlpha = from ? ease(t / MOVE) : 1;
    g.strokeText(name, x, y);
    g.fillText(name, x, y);
    g.globalAlpha = 1;
  }

  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || !root.isConnected) return;
    if (now - last >= 30) {
      const step = Math.min(0.1, (now - last) / 1000);
      t += step;
      clock += step;
      last = now;
      draw();
      next.classList.toggle("ready", t > 6 && scene < SCENES - 1);
    }
    frame = requestAnimationFrame(tick);
  }
  function run() {
    if (calm.matches) { // no motion: show each scene as it ends up
      t = 9;
      clock = 9;
      from = null;
      return draw();
    }
    last = performance.now();
    frame ||= requestAnimationFrame(tick);
  }
  function go(to) {
    // The first scene always starts over from a quiet Sun, instead of moving there from the scene before.
    from = to ? shown : null;
    if (!to && !calm.matches) for (const canvas of [glass, sheet]) canvas.animate({opacity: [0, 1]}, 700);
    scene = to;
    t = 0;
    name();
    run();
  }
  function name() {
    const end = scene === SCENES - 1;
    caption.replaceChildren(Object.assign(document.createElement("span"), {textContent: `${scene + 1} of ${SCENES}`}), steps[scene].dataset.line);
    steps.forEach((li, i) => li.classList.toggle("now", i === scene));
    back.style.visibility = scene ? "" : "hidden";
    next.setAttribute("aria-label", end ? "Start again" : "Next scene");
    next.querySelector("path").setAttribute("d", end ? AGAIN : NEXT);
    next.classList.remove("ready");
  }
  back.onclick = () => go(scene - 1);
  next.onclick = () => go((scene + 1) % SCENES);
  name();
  new ResizeObserver(() => paint && draw()).observe(sheet);
  document.addEventListener("visibilitychange", () => visible && !document.hidden && run());
  // It's set up when it's first about to be seen, and it only runs while it's in view.
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= (shown ? 0.1 : 0.6); // it waits to begin until most of it can be seen
    if (!visible) return;
    try {
      paint ??= painter(glass, photos);
    } catch {
      paint = () => {}; // without WebGL, the drawing on top still shows the story
    }
    run();
  }, {threshold: [0.1, 0.6]}).observe(sheet);
}
