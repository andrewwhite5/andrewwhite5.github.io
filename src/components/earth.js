// The front page: Earth and the Moon. Either can be in front, with the other in the background.
// Earth is shown at night with an aurora ring around each magnetic pole.
// The ring moves toward the equator as Dst falls. Its position is a rough guide, not a forecast.
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, DoubleSide, Euler, Group, Matrix4, Mesh, NoColorSpace, PerspectiveCamera,
  Points, Quaternion, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer
} from "three";
import {auroraEdge, edgeAt, nightShift, ringWidth, strength} from "./dst.js";
import {MOON, labelSpot, moonView} from "./moon.js";
import {sunOver} from "./sun.js";
import {showing, tiltTo} from "./turn.js";

const RAD = Math.PI / 180;
const SIDELIGHT = new Vector3(-0.82, 0.17, 0.55).normalize(); // where the sun is once the Moon is in front, as the camera sees it
const FRAME_MS = 32;

const place = (lat, lon) => new Vector3(
  Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD));
const POLE = place(80.85, -72.76); // geomagnetic north pole, 2025
// The zoom lands in northern Canada, gliding in from the south. Spin and tilt are how the globe is turned for it.
const LANDING = {lat: 58, spin: 10, tilt: 38};
const HOME = {earth: {spin: -5, tilt: 6}, moon: {spin: 90, tilt: 0}}; // at 90, the far side of the Moon faces you
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (k) => k * k * (3 - 2 * k);

const SHADER = `
  float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  const vec3 GREEN = vec3(0.3, 0.85, 0.55);
  const vec3 MAGENTA = vec3(0.95, 0.2, 0.62);
  // The same rules as edgeAt and ringWidth in dst.js. Around is the direction from the magnetic axis to this spot.
  uniform float edge, shift, wideMidnight, wideNoon, daylight; uniform vec3 night, sun;
  float edgeHere(vec3 around) { return edge + shift * (1.0 - dot(around, night)); }
  float widthHere(vec3 around) { return mix(wideNoon, wideMidnight, 0.5 + 0.5 * dot(around, night)); }
  // Twilight hides the aurora: it fades as the sun climbs from 12 to 6 degrees below the horizon.
  float shows(vec3 n) { return 1.0 - daylight * smoothstep(${Math.sin(-12 * RAD).toFixed(4)}, ${Math.sin(-6 * RAD).toFixed(4)}, dot(n, sun)); }
  // From 0 at night to 1 in daylight, through a band of twilight. Takes the sine of the sun's height.
  float dayness(float height) { return smoothstep(-0.12, 0.16, height); }`;

// Resolves to null if the browser can't draw 3D. The page then shows its plain list of projects.
// Pointers are the two project labels, and behind is the button over whichever globe is in the background.
export function earth(box, pointers, behind, images, startDst) {
  box.running?.stop();
  const canvas = document.createElement("canvas");
  let renderer;
  try {
    renderer = new WebGLRenderer({canvas, antialias: true, alpha: true});
  } catch {
    return null;
  }
  box.replaceChildren(canvas);
  const {signal, abort} = (() => {
    const c = new AbortController();
    return {signal: c.signal, abort: () => c.abort()};
  })();

  const shared = {time: {value: 0}, edge: {value: 63}, storm: {value: 0}, pole: {value: POLE},
    sun: {value: new Vector3()}, daylight: {value: 1},
    shift: {value: 0}, wideMidnight: {value: 0}, wideNoon: {value: 0}, night: {value: new Vector3()}};
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.005, 90);
  const globe = new Group();
  scene.add(globe);

  // The globe shows as soon as Earth's two maps arrive. The Moon follows when its own map does.
  const load = (url, done, colors = SRGBColorSpace) => {
    const texture = new TextureLoader().load(url, done);
    texture.colorSpace = colors;
    texture.anisotropy = 8;
    return texture;
  };
  let waiting = 2;
  const [night, day] = [images.night, images.day].map((url) => load(url, () => {
    if (!--waiting) canvas.style.opacity = 1;
  }));
  const ground = load(images.moon, () => (moon.visible = true));
  const relief = {value: 0}; // the craters are flat until their map arrives
  const slopes = load(images.moonSlopes, () => (relief.value = 2), NoColorSpace);
  globe.add(new Mesh(new SphereGeometry(1, 128, 96), new ShaderMaterial({
    uniforms: {...shared, map: {value: night}, dayMap: {value: day}},
    vertexShader: `varying vec2 vUv; varying vec3 n; varying vec3 seen; varying vec3 facing;
      void main() { vUv = uv; n = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0);
        seen = normalize(-p.xyz); facing = normalize(normalMatrix * normal); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D map, dayMap; uniform float time, storm; uniform vec3 pole;
      varying vec2 vUv; varying vec3 n; varying vec3 seen; varying vec3 facing; ${SHADER}
      void main() {
        vec3 ground = texture2D(map, vUv).rgb;
        float height = dot(n, sun);
        float day = dayness(height) * daylight;
        // NASA's colors are muted and cooled a little, to sit with the rest of the page.
        vec3 lit = texture2D(dayMap, vUv).rgb;
        lit = mix(vec3(dot(lit, vec3(0.3, 0.55, 0.15))), lit, 0.5) * vec3(0.92, 0.98, 1.06) * (0.3 + 0.95 * max(height, 0.0));
        float lights = smoothstep(0.0, 0.08, ground.r - ground.b);
        ground = mix(vec3(dot(ground, vec3(0.3, 0.5, 0.2))) * vec3(0.85, 0.95, 1.1), ground, lights) * mix(vec3(1.7), vec3(1.7, 1.2, 0.62), lights) + vec3(0.0035, 0.006, 0.011);
        ground = mix(ground, lit, day);
        float lat = degrees(asin(clamp(abs(dot(n, pole)), 0.0, 1.0)));
        vec3 around = normalize(n - pole * dot(n, pole));
        float wide = widthHere(around);
        float wave = 0.5 * wide * (noise(n * 5.0 + time * 0.03) - 0.5);
        float d = (lat - edgeHere(around) + wave) / wide;
        float band = smoothstep(-0.2, 0.2, d) * (1.0 - smoothstep(0.65, 1.35, d)); // half as bright at either edge
        // Streaks run toward the pole: fine around the ring, long across it.
        vec3 ring = around + pole * lat * 0.004;
        float folds = 0.3 + 1.5 * noise(ring * 42.0 + time * 0.08) * (0.3 + noise(ring * 7.0 - time * 0.05));
        vec3 tint = mix(GREEN, MAGENTA, clamp(storm * 1.25 * (1.0 - d) * (0.4 + noise(n * 6.0 + 9.0)), 0.0, 1.0));
        float rim = pow(1.0 - max(dot(seen, facing), 0.0), 3.0);
        vec3 c = ground + tint * band * folds * (0.15 + 0.57 * storm) * shows(n) + vec3(0.04, 0.075, 0.13) * rim * (0.35 + 2.4 * day);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`
  })));

  // Standing curtains of light, two per hemisphere. They reach about 240 km up, and 700 km in the strongest storms.
  for (const south of [1, -1]) for (const rowAt of [0.15, 0.55]) {
    const around = 720, up = 6;
    const at = new Float32Array((around + 1) * (up + 1) * 2), index = [];
    for (let i = 0, k = 0; i <= around; i++) for (let j = 0; j <= up; j++) {
      at[k++] = (i / around) * Math.PI * 2;
      at[k++] = j / up;
      if (i < around && j < up) {
        const a = i * (up + 1) + j, b = a + up + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const shape = new BufferGeometry();
    shape.setAttribute("position", new BufferAttribute(new Float32Array((at.length / 2) * 3), 3));
    shape.setAttribute("at", new BufferAttribute(at, 2));
    shape.setIndex(index);
    const side = new Vector3(0, 0, 1).cross(POLE).normalize();
    const curtain = new Mesh(shape, new ShaderMaterial({
      uniforms: {...shared, south: {value: south}, rowAt: {value: rowAt}, a: {value: side}, b: {value: POLE.clone().cross(side)}},
      transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
      vertexShader: `attribute vec2 at; uniform vec3 pole, a, b; uniform float time, storm, south, rowAt;
        varying float high; varying vec3 n; ${SHADER}
        void main() {
          vec3 flat_ = a * cos(at.x) + b * sin(at.x);
          float lat = edgeHere(flat_ * south) + widthHere(flat_ * south) * (rowAt + 0.5 * (noise(flat_ * 4.0 + time * 0.04 + rowAt * 9.0) - 0.5)
            + 0.2 * (noise(flat_ * 17.0 - time * 0.07) - 0.5));
          n = (pole * sin(radians(lat)) + flat_ * cos(radians(lat))) * south;
          high = at.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(n * (1.003 + high * (0.035 + 0.075 * storm)), 1.0);
        }`,
      fragmentShader: `uniform float time, storm; varying float high; varying vec3 n; ${SHADER}
        void main() {
          float rays = noise(n * 70.0 + time * 0.12) * (0.35 + noise(n * 9.0 - time * 0.07));
          float fade = smoothstep(0.0, 0.2, high) * pow(1.0 - high, 1.6);
          vec3 tint = mix(GREEN, MAGENTA, clamp(high * 1.4 + storm * 0.55 - 0.25, 0.0, 1.0) * min(1.0, storm * 2.2));
          gl_FragColor = vec4(tint, rays * fade * (0.5 + 0.25 * storm) * shows(n));
          #include <colorspace_fragment>
        }`
    }));
    curtain.frustumCulled = false;
    globe.add(curtain);
  }

  // The Moon, lit by the same sun. A dim light from over your left shoulder keeps its night side visible.
  // The slopes are doubled, because at their true size the craters barely show from this far away.
  const sunward = {value: new Vector3()};
  const moon = new Mesh(new SphereGeometry(MOON, 96, 64), new ShaderMaterial({
    uniforms: {sunward, relief, map: {value: ground}, slopes: {value: slopes}},
    vertexShader: `varying vec2 at; varying vec3 w, east; void main() { at = uv; vec3 n = normalize(position); w = mat3(modelMatrix) * n;
      east = mat3(modelMatrix) * vec3(n.z, 0.0, -n.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 sunward; uniform sampler2D map, slopes; uniform float relief; varying vec2 at; varying vec3 w, east;
      void main() {
        // A little extra contrast, to show the craters.
        vec3 ground = pow(texture2D(map, at).rgb, vec3(1.3)) * 0.95;
        // Made by scripts/moon_slopes.py: the slope toward the east in the top half, and toward the north in the bottom half.
        vec2 rise = vec2(texture2D(slopes, vec2(at.x, 0.5 + at.y * 0.5)).r, texture2D(slopes, vec2(at.x, at.y * 0.5)).r);
        rise = (rise * 2.0 - 1.0) * 0.35 * relief;
        vec3 n = normalize(w), e = normalize(east + 1e-5);
        vec3 tilted = normalize(n - e * rise.x - cross(n, e) * rise.y);
        float day = smoothstep(-0.05, 0.6, dot(tilted, sunward)) * smoothstep(-0.15, 0.1, dot(n, sunward));
        vec3 shoulder = normalize((vec4(-0.7, 0.55, 0.65, 0.0) * viewMatrix).xyz);
        gl_FragColor = vec4(ground * (0.03 + 0.33 * max(dot(tilted, shoulder), 0.0) + 1.05 * day), 1.0);
        #include <colorspace_fragment>
      }`
  }));
  moon.visible = false;
  scene.add(moon);

  // The air around the planet: a thin line, bright by day and faint at night. It fades on the way down.
  // The real air is thinner still, about 1.5% of the way to the center, but that would barely show.
  const air = {value: 1};
  scene.add(new Mesh(new SphereGeometry(1.22, 64, 48), new ShaderMaterial({
    uniforms: {air, sunward},
    side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `varying vec3 w; void main() { w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform float air; uniform vec3 sunward; varying vec3 w; void main() {
      float miss = length(cross(cameraPosition, normalize(w - cameraPosition)));
      gl_FragColor = vec4(0.34, 0.56, 0.86, air * mix(0.1, 0.6, smoothstep(-0.25, 0.4, dot(normalize(w), sunward))) * pow(smoothstep(1.05, 1.0, miss), 2.0)); }`
  })));

  const starAt = [], starColor = [];
  let seed = 5;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1700; i++) {
    const z = 2 * random() - 1, t = random() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    starAt.push(30 * r * Math.cos(t), 30 * z, 30 * r * Math.sin(t));
    const glow = 0.12 + 0.75 * random() ** 4;
    starColor.push(glow, glow, glow * 0.94);
  }
  const starShape = new BufferGeometry();
  starShape.setAttribute("position", new BufferAttribute(new Float32Array(starAt), 3));
  starShape.setAttribute("tone", new BufferAttribute(new Float32Array(starColor), 3));
  const stars = new Points(starShape, new ShaderMaterial({
    depthTest: false, depthWrite: false,
    vertexShader: `attribute vec3 tone; varying vec3 c; void main() { c = tone; gl_PointSize = 1.6 + tone.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 c; void main() { gl_FragColor = vec4(c, 1.0); }`
  }));
  stars.renderOrder = -1; // behind everything
  stars.frustumCulled = false;
  scene.add(stars);

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const turns = {earth: {...HOME.earth}, moon: {...HOME.moon}};
  let front = "earth", righting = null;
  let side = 0, swinging = null; // side runs from 0, with Earth in front, to 1, with the Moon in front
  let view = null; // where the Moon is, from moonView
  let far = 3.7, dst = startDst ?? 0, shown = dst;
  let active = false, dragging = null, idleUntil = 0, last = 0, near = 0, flight = null;
  const spinTurn = new Quaternion(), tiltTurn = new Quaternion();
  const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);

  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    far = 4;
    if (camera.aspect <= 1.1) {
      // Narrow screens: fit the globe between the tagline with the label below it and the panel, about 245px each.
      const radius = Math.min(w * 0.42, Math.max(80, (h - 490) / 2));
      far = 1 / Math.sin(Math.atan((radius / (h / 2)) * Math.tan((camera.fov / 2) * RAD)));
    }
    // The background globe sits high on the right, just clear of the one in front.
    const slope = Math.tan(Math.asin(1 / far));
    view = moonView({far, side: slope * (camera.aspect > 1.1 ? 1.03 : 0.95), down: -slope * (camera.aspect > 1.1 ? 0.83 : 0.86)});
    moon.position.set(...view.moon);
    frameView();
  }

  // Wide screens put the globe right of center, beside the text. The offset fades out while zooming in.
  function frameView() {
    const w = box.clientWidth, h = box.clientHeight, k = 1 - near;
    const wide = camera.aspect > 1.1;
    camera.setViewOffset(w, h, wide ? -w * 0.17 * k : 0, wide ? 0 : -h * 0.01 * k, w, h);
  }

  // The point on the northern ring closest to the viewer, so the pointer is always on the aurora.
  function anchor() {
    const toViewer = Z.clone().applyQuaternion(globe.quaternion.clone().invert());
    const out = toViewer.addScaledVector(POLE, -toViewer.dot(POLE)).normalize();
    const midnight = out.dot(shared.night.value);
    const width = shared.wideNoon.value + (shared.wideMidnight.value - shared.wideNoon.value) * (1 + midnight) / 2;
    const lat = (edgeAt(shared.edge.value, midnight) + width * 0.4) * RAD;
    return POLE.clone().multiplyScalar(Math.sin(lat)).addScaledVector(out, Math.cos(lat)).applyQuaternion(globe.quaternion);
  }

  // How much of the screen's height the front globe's radius takes up, as a share of half the height.
  const frontRadius = () => Math.tan(Math.asin(1 / far)) / Math.tan((camera.fov / 2) * RAD);

  // Puts a label's dot on a spot and joins the two with a line. The label sits just above the globe, or, when it's low, just above the dot.
  function label(pointer, spot, shows, low = false) {
    const p = spot.clone().project(camera);
    const y = ((1 - p.y) / 2) * box.clientHeight;
    pointer.style.transform = `translate(${((p.x + 1) / 2) * box.clientWidth}px, ${y}px)`;
    pointer.style.setProperty("--shows", shows);
    pointer.style.visibility = shows ? "" : "hidden";
    const top = (box.clientHeight / 2) * (1 - frontRadius()) - (camera.aspect > 1.1 ? 0 : box.clientHeight * 0.01);
    pointer.style.setProperty("--lead", `${low ? 34 : Math.max(34, y - top + 10)}px`);
  }

  // How Earth is turned once the Moon is in front: the real sun falls on both from the left, and north is as near the top as that allows.
  // Day and night stay true on Earth's map. Only the place you're looking from is chosen, so the Moon's phase isn't today's.
  function sunlit() {
    const basis = (toSun, north) => {
      const up = north.clone().addScaledVector(toSun, -north.dot(toSun)).normalize();
      return new Matrix4().makeBasis(toSun, up, new Vector3().crossVectors(toSun, up));
    };
    const facing = new Quaternion().setFromEuler(new Euler(view.pitch, view.yaw, 0, "YXZ"));
    const turn = basis(SIDELIGHT.clone().applyQuaternion(facing), Y.clone().applyQuaternion(facing));
    return new Quaternion().setFromRotationMatrix(turn.multiply(basis(shared.sun.value, Y).transpose()));
  }

  function pose() {
    const {spin, tilt} = turns.earth;
    // While zooming, the globe turns until northern Canada is ahead.
    const down = side ? 0 : near; // how far down toward Earth
    const turned = ease(clamp(down * 1.7, 0, 1));
    const away = ((LANDING.spin - spin) % 360 + 540) % 360 - 180;
    spinTurn.setFromAxisAngle(Y, (spin + away * turned) * RAD);
    tiltTurn.setFromAxisAngle(X, (tilt + (LANDING.tilt - tilt) * turned) * RAD);
    globe.quaternion.multiplyQuaternions(tiltTurn, spinTurn);
    if (side) globe.quaternion.slerp(sunlit(), side);
    globe.updateMatrixWorld();
    sunward.value.copy(shared.sun.value).applyQuaternion(globe.quaternion);
    const spot = anchor();

    // One continuous glide: the distance to the landing spot shrinks steadily while the path flattens out.
    // Everything stays in the plane x = 0, so the view only ever pitches up and never rolls.
    const up = (LANDING.lat - LANDING.tilt) * RAD;
    const land = new Vector3(0, Math.sin(up), Math.cos(up));
    const south = new Vector3(0, -Math.cos(up), Math.sin(up));
    const start = Z.clone().multiplyScalar(far).sub(land);
    const steep = Math.atan2(start.dot(land), start.dot(south));
    const slope = steep + (7 * RAD - steep) * ease(clamp(down * 1.5, 0, 1));
    const reach = Math.exp(Math.log(start.length()) * (1 - down) + Math.log(0.06) * down);
    camera.position.copy(land).addScaledVector(south, reach * Math.cos(slope)).addScaledVector(land, reach * Math.sin(slope));
    const ahead = land.clone().multiplyScalar(ease(clamp(down * 1.5, 0, 1)));
    ahead.addScaledVector(land, reach * 0.3 * ease(clamp((down - 0.6) / 0.4, 0, 1)));
    camera.up.crossVectors(X, ahead.clone().sub(camera.position).normalize());
    camera.lookAt(ahead);
    // The spot on the Moon that its label points at.
    const {x, y, above} = labelSpot(pointers.moon.firstElementChild.offsetWidth, frontRadius() * box.clientHeight / 2);
    const moonSpot = new Vector3(x, y, Math.sqrt(1 - x * x - y * y));
    const toSpot = new Quaternion().setFromUnitVectors(Z, moonSpot);
    if (side) {
      // Swing around, always facing a point between the two globes and backing away in the middle to clear them.
      const away = view.close * (1 - near) + MOON * 1.15 * near;
      // Halfway around, the two are side by side, and both should fit across the screen.
      const fits = moon.position.length() / 2 / (0.85 * camera.aspect * Math.tan((camera.fov / 2) * RAD));
      const back = Math.max(far * 0.8, fits - (far + view.close) / 2);
      camera.rotation.set(view.pitch * side, view.yaw * side, 0, "YXZ");
      moonSpot.applyQuaternion(camera.quaternion);
      // On the way down, circle around until the label's spot is straight ahead.
      camera.quaternion.multiply(new Quaternion().slerp(toSpot, ease(clamp(near * 1.5, 0, 1))));
      camera.position.set(0, 0, far + (away - far) * side + back * Math.sin(Math.PI * side))
        .applyQuaternion(camera.quaternion).addScaledVector(moon.position, side);
    }
    moon.rotation.set(turns.moon.tilt * RAD, turns.moon.spin * RAD, 0, "XYZ");
    // Square to the camera once the Moon is in front, so its equator runs across the middle and the poles sit at the edges.
    // The near side starts out facing Earth, as it does in reality, so from there you see the far side.
    moon.quaternion.premultiply(tiltTurn.setFromAxisAngle(X, view.pitch)).premultiply(spinTurn.setFromAxisAngle(Y, view.yaw));
    camera.updateMatrixWorld();
    stars.position.copy(camera.position); // too far away to shift as the camera moves
    air.value = 1 - 0.85 * ease(clamp((down - 0.3) / 0.5, 0, 1));
    frameView();
    // Looking south, the aurora goes behind the globe, so the label goes with it.
    label(pointers.earth, spot.multiplyScalar(1.02), showing(spot.z) * clamp(1 - side * 6, 0, 1));
    label(pointers.moon, moonSpot.multiplyScalar(MOON).add(moon.position), clamp(side * 6 - 5, 0, 1), !above);

    // The button over the background globe, which brings it forward.
    const settled = side === 0 || side === 1;
    behind.style.visibility = settled ? "" : "hidden";
    if (settled) {
      const [center, radius] = side ? [new Vector3(), 1] : [moon.position, MOON];
      const size = Math.max(44, radius / camera.position.distanceTo(center) * box.clientHeight / Math.tan((camera.fov / 2) * RAD));
      const p = center.clone().project(camera);
      behind.style.width = behind.style.height = `${size}px`;
      behind.style.transform = `translate(${((p.x + 1) / 2) * box.clientWidth - size / 2}px, ${((1 - p.y) / 2) * box.clientHeight - size / 2}px)`;
    }
    box.parentElement.style.setProperty("--text", clamp(1 - near * 4, 0, 1));
  }

  function draw(now) {
    shared.time.value = still.matches ? 0 : now / 1000;
    // A big storm's ring sits south of the landing spot, so on the way down it moves north to stay in view.
    const edge = auroraEdge(shown);
    shared.edge.value = edge + (63 - edge) * ease(clamp((side ? 0 : near) / 0.6, 0, 1));
    shared.storm.value = strength(shown) ** 0.8;
    const over = sunOver(Date.now());
    shared.sun.value.copy(place(over.lat, over.lon));
    shared.shift.value = nightShift(shared.edge.value);
    const width = ringWidth(edge);
    shared.wideMidnight.value = width.midnight;
    shared.wideNoon.value = width.noon;
    shared.night.value.copy(shared.sun.value).addScaledVector(POLE, -shared.sun.value.dot(POLE)).normalize().negate();
    shared.daylight.value = 1 - ease(clamp((side ? 0 : near) / 0.5, 0, 1)); // night falls on the way down, to match the project's sky
    pose();
    renderer.render(scene, camera);
  }

  function tick(now) {
    if (signal.aborted || !canvas.isConnected) return;
    requestAnimationFrame(tick);
    if (!active || now - last < (flight || swinging ? 10 : FRAME_MS)) return;
    const step = Math.min(0.1, (now - last) / 1000);
    last = now;
    shown += (dst - shown) * (still.matches ? 1 : 1 - Math.exp(-step / 0.4));
    if (swinging) {
      swinging.begun ??= now;
      const k = clamp((now - swinging.begun) / swinging.ms, 0, 1);
      side = swinging.to ? ease(k) : 1 - ease(k);
      if (k === 1) {
        const {done} = swinging;
        swinging = null;
        done();
      }
    } else if (flight) {
      flight.begun ??= now;
      const k = clamp((now - flight.begun) / flight.ms, 0, 1);
      near = flight.from + (flight.to - flight.from) * ease(k);
      if (flight.onStep(near) || k === 1) {
        const {done} = flight;
        flight = null;
        done();
      }
    } else if (righting) {
      righting.begun ??= now;
      const k = still.matches ? 1 : ease(clamp((now - righting.begun) / 900, 0, 1));
      turns[front].spin = righting.spin + righting.away * k;
      turns[front].tilt = righting.tilt + (HOME[front].tilt - righting.tilt) * k;
      if (k === 1) righting = null;
    } else if (!dragging && !still.matches && now > idleUntil) {
      turns[front].spin += step * 1.6;
    }
    draw(now);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (flight || swinging) return;
    righting = null;
    dragging = {x: e.clientX, y: e.clientY};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const scale = 110 / box.clientHeight;
    const turn = turns[front];
    turn.spin += (e.clientX - dragging.x) * scale;
    turn.tilt = tiltTo(turn.tilt + (e.clientY - dragging.y) * scale);
    dragging = {x: e.clientX, y: e.clientY};
    api.onTurn?.();
  });
  for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => {
    dragging = null;
    idleUntil = performance.now() + 2500;
  });

  const sizes = new ResizeObserver(resize);
  sizes.observe(box);
  requestAnimationFrame(tick);

  const api = {
    setDst: (v) => (dst = v ?? 0),
    show(on, at = near, body = front) {
      active = on;
      near = at;
      righting = null;
      front = body;
      side = body === "moon" ? 1 : 0;
      if (at > 0) turns[front] = {...HOME[front]}; // come back out to the starting view
      if (on) resize();
    },
    // Brings the other globe to the front.
    swing: (body, ms) => new Promise((done) => {
      righting = dragging = null;
      front = body;
      swinging = {to: body === "moon" ? 1 : 0, ms, done};
    }),
    // Turns the globe back to how it started.
    reset() {
      const {spin, tilt} = turns[front];
      righting = {spin, tilt, away: ((HOME[front].spin - spin) % 360 + 540) % 360 - 180};
      idleUntil = performance.now() + 2500;
    },
    // Moves the camera toward 1 (at the aurora) or 0 (out in space), calling onStep with the position.
    // The trip ends early if onStep returns true.
    fly: (to, ms, onStep) => new Promise((done) => {
      // Allow a little longer when the globe has further to turn.
      const away = side ? 0 : Math.abs(((LANDING.spin - turns.earth.spin) % 360 + 540) % 360 - 180);
      flight = {from: near, to, ms: ms * (1 + 0.4 * away / 180), onStep, done};
    }),
    stop() {
      abort();
      sizes.disconnect();
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
  box.running = api;
  return api;
}
