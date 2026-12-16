// The front page: Earth at night with an aurora ring around each magnetic pole.
// The ring moves toward the equator as Dst falls. Its position is a rough guide, not a forecast.
import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, PerspectiveCamera,
  Points, Quaternion, Scene, ShaderMaterial, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer
} from "three";

const RAD = Math.PI / 180;
const FRAME_MS = 32;
const FULL_STORM = 400;

const place = (lat, lon) => new Vector3(
  Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD));
const POLE = place(80.85, -72.76); // geomagnetic north pole, 2025
// The zoom lands in northern Canada, gliding in from the south. Spin and tilt are how the globe is turned for it.
const LANDING = {lat: 58, spin: 10, tilt: 38};
const HOME = {spin: -5, tilt: 6};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (k) => k * k * (3 - 2 * k);

// Magnetic latitude of the ring's edge nearest the equator. Storms use Yokoyama et al. (1998),
// Dst = 60 - 3400 cos^6(latitude). Quiet days use the low 60s, in line with NOAA's Kp guide.
export function auroraEdge(dst) {
  const storm = Math.acos(((60 - Math.min(0, dst)) / 3400) ** (1 / 6)) / RAD;
  const k = ease(clamp(-dst / 50, 0, 1));
  return 63 + (storm - 63) * k;
}

// Where the sun is directly overhead, in degrees. Good to about half a degree, which is plenty for a globe.
export function sunOver(date) {
  const days = date / 864e5 - 10957.5; // since noon on 1 January 2000, UTC
  const mean = 280.46 + 0.9856474 * days;
  const orbit = (357.528 + 0.9856003 * days) * RAD;
  const along = (mean + 1.915 * Math.sin(orbit) + 0.02 * Math.sin(2 * orbit)) * RAD;
  const slant = (23.439 - 4e-7 * days) * RAD;
  const ascension = Math.atan2(Math.cos(slant) * Math.sin(along), Math.cos(along)) / RAD;
  const sidereal = 280.46062 + 360.98564737 * days;
  const lon = (((ascension - sidereal) % 360) + 540) % 360;
  return {lat: Math.asin(Math.sin(slant) * Math.sin(along)) / RAD, lon: (lon < 0 ? lon + 360 : lon) - 180};
}

const NOISE = `
  float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  const vec3 GREEN = vec3(0.3, 0.85, 0.55);
  const vec3 MAGENTA = vec3(0.95, 0.2, 0.62);`;

// Resolves to null if the browser can't draw 3D. The page then shows its plain list of projects.
export function earth(box, pointer, images, startDst) {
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
    sun: {value: new Vector3()}, daylight: {value: 1}};
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.005, 60);
  const globe = new Group();
  scene.add(globe);

  let waiting = 2;
  const [night, day] = [images.night, images.day].map((url) => {
    const texture = new TextureLoader().load(url, () => --waiting || (canvas.style.opacity = 1));
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  });
  globe.add(new Mesh(new SphereGeometry(1, 128, 96), new ShaderMaterial({
    uniforms: {...shared, map: {value: night}, dayMap: {value: day}},
    vertexShader: `varying vec2 vUv; varying vec3 n; varying vec3 seen; varying vec3 facing;
      void main() { vUv = uv; n = normalize(position); vec4 p = modelViewMatrix * vec4(position, 1.0);
        seen = normalize(-p.xyz); facing = normalize(normalMatrix * normal); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D map, dayMap; uniform float time, edge, storm, daylight; uniform vec3 pole, sun;
      varying vec2 vUv; varying vec3 n; varying vec3 seen; varying vec3 facing; ${NOISE}
      void main() {
        vec3 ground = texture2D(map, vUv).rgb;
        float height = dot(n, sun);
        float day = smoothstep(-0.12, 0.16, height) * daylight;
        // NASA's colors are muted and cooled a little, to sit with the rest of the page.
        vec3 lit = texture2D(dayMap, vUv).rgb;
        lit = mix(vec3(dot(lit, vec3(0.3, 0.55, 0.15))), lit, 0.5) * vec3(0.92, 0.98, 1.06) * (0.3 + 0.95 * max(height, 0.0));
        float lights = smoothstep(0.0, 0.08, ground.r - ground.b);
        ground = mix(vec3(dot(ground, vec3(0.3, 0.5, 0.2))) * vec3(0.85, 0.95, 1.1), ground, lights) * mix(vec3(1.7), vec3(1.7, 1.2, 0.62), lights) + vec3(0.0035, 0.006, 0.011);
        ground = mix(ground, lit, day);
        float lat = degrees(asin(clamp(abs(dot(n, pole)), 0.0, 1.0)));
        float wide = 5.0 + 11.0 * storm;
        float wave = 3.0 * (noise(n * 5.0 + time * 0.03) - 0.5);
        float d = (lat - edge + wave) / wide;
        float band = smoothstep(-0.25, 0.2, d) * (1.0 - smoothstep(0.3, 1.1, d));
        // Streaks run toward the pole: fine around the ring, long across it.
        vec3 ring = normalize(n - pole * dot(n, pole)) + pole * lat * 0.004;
        float folds = 0.3 + 1.5 * noise(ring * 42.0 + time * 0.08) * (0.3 + noise(ring * 7.0 - time * 0.05));
        vec3 tint = mix(GREEN, MAGENTA, clamp(storm * 1.25 * (1.0 - d) * (0.4 + noise(n * 6.0 + 9.0)), 0.0, 1.0));
        float rim = pow(1.0 - max(dot(seen, facing), 0.0), 3.0);
        vec3 c = ground + tint * band * folds * (0.15 + 0.57 * storm) * (1.0 - 0.6 * day) + vec3(0.04, 0.075, 0.13) * rim * (1.0 + 2.0 * day);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`
  })));

  // Standing curtains of light, two per hemisphere. Their height is exaggerated so they can be seen.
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
      vertexShader: `attribute vec2 at; uniform vec3 pole, a, b; uniform float time, edge, storm, south, rowAt;
        varying float high; varying vec3 n; ${NOISE}
        void main() {
          vec3 flat_ = a * cos(at.x) + b * sin(at.x);
          float lat = edge + (5.0 + 11.0 * storm) * rowAt + 3.0 * (noise(flat_ * 4.0 + time * 0.04 + rowAt * 9.0) - 0.5)
            + 1.1 * (noise(flat_ * 17.0 - time * 0.07) - 0.5);
          n = (pole * sin(radians(lat)) + flat_ * cos(radians(lat))) * south;
          high = at.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(n * (1.003 + high * (0.035 + 0.075 * storm)), 1.0);
        }`,
      fragmentShader: `uniform float time, storm, daylight; uniform vec3 sun; varying float high; varying vec3 n; ${NOISE}
        void main() {
          float rays = noise(n * 70.0 + time * 0.12) * (0.35 + noise(n * 9.0 - time * 0.07));
          float fade = smoothstep(0.0, 0.2, high) * pow(1.0 - high, 1.6);
          vec3 tint = mix(GREEN, MAGENTA, clamp(high * 1.4 + storm * 0.55 - 0.25, 0.0, 1.0) * min(1.0, storm * 2.2));
          gl_FragColor = vec4(tint, rays * fade * (0.5 + 0.25 * storm) * (1.0 - 0.6 * daylight * smoothstep(-0.12, 0.16, dot(n, sun))));
          #include <colorspace_fragment>
        }`
    }));
    curtain.frustumCulled = false;
    globe.add(curtain);
  }

  const sunward = {value: new Vector3()};
  const air = {value: 1}; // the glow around the planet, which thins out on the way down
  scene.add(new Mesh(new SphereGeometry(1.22, 64, 48), new ShaderMaterial({
    uniforms: {air, sunward},
    side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `varying vec3 w; void main() { w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `uniform float air; uniform vec3 sunward; varying vec3 w; void main() {
      float miss = length(cross(cameraPosition, normalize(w - cameraPosition)));
      gl_FragColor = vec4(0.34, 0.56, 0.86, air * mix(0.14, 0.34, smoothstep(-0.3, 0.5, dot(normalize(w), sunward))) * pow(smoothstep(1.16, 1.0, miss), 3.0)); }`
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
  scene.add(new Points(starShape, new ShaderMaterial({
    vertexShader: `attribute vec3 tone; varying vec3 c; void main() { c = tone; gl_PointSize = 1.6 + tone.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 c; void main() { gl_FragColor = vec4(c, 1.0); }`
  })));

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let {spin, tilt} = HOME, righting = null;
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
      // Narrow screens: fit the globe between the tagline with its label and the panel, about 245px each.
      const radius = Math.min(w * 0.42, Math.max(80, (h - 490) / 2));
      far = 1 / Math.sin(Math.atan((radius / (h / 2)) * Math.tan((camera.fov / 2) * RAD)));
    }
    frameView();
  }

  // Wide screens put the globe right of center, beside the text. The offset fades out while zooming in.
  function frameView() {
    const w = box.clientWidth, h = box.clientHeight, k = 1 - near;
    const wide = camera.aspect > 1.1;
    camera.setViewOffset(w, h, wide ? -w * 0.17 * k : 0, wide ? 0 : h * 0.01 * k, w, h);
  }

  // The point on the northern ring closest to the viewer, so the pointer is always on the aurora.
  function anchor() {
    const toViewer = Z.clone().applyQuaternion(globe.quaternion.clone().invert());
    const out = toViewer.addScaledVector(POLE, -toViewer.dot(POLE)).normalize();
    const lat = (shared.edge.value + (5 + 11 * shared.storm.value) * 0.3) * RAD;
    return POLE.clone().multiplyScalar(Math.sin(lat)).addScaledVector(out, Math.cos(lat)).applyQuaternion(globe.quaternion);
  }

  function pose() {
    // While zooming, the globe turns until northern Canada is ahead.
    const turned = ease(clamp(near * 1.7, 0, 1));
    const away = ((LANDING.spin - spin) % 360 + 540) % 360 - 180;
    spinTurn.setFromAxisAngle(Y, (spin + away * turned) * RAD);
    tiltTurn.setFromAxisAngle(X, (tilt + (LANDING.tilt - tilt) * turned) * RAD);
    globe.quaternion.multiplyQuaternions(tiltTurn, spinTurn);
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
    const slope = steep + (7 * RAD - steep) * ease(clamp(near * 1.5, 0, 1));
    const reach = Math.exp(Math.log(start.length()) * (1 - near) + Math.log(0.06) * near);
    camera.position.copy(land).addScaledVector(south, reach * Math.cos(slope)).addScaledVector(land, reach * Math.sin(slope));
    const ahead = land.clone().multiplyScalar(ease(clamp(near * 1.5, 0, 1)));
    ahead.addScaledVector(land, reach * 0.3 * ease(clamp((near - 0.6) / 0.4, 0, 1)));
    camera.up.crossVectors(X, ahead.clone().sub(camera.position).normalize());
    camera.lookAt(ahead);
    camera.updateMatrixWorld();
    air.value = 1 - 0.85 * ease(clamp((near - 0.3) / 0.5, 0, 1));
    frameView();
    const p = spot.clone().multiplyScalar(1.02).project(camera);
    const y = ((1 - p.y) / 2) * box.clientHeight;
    pointer.style.transform = `translate(${((p.x + 1) / 2) * box.clientWidth}px, ${y}px)`;
    // The label floats just above the globe, so it never covers the aurora. A line joins the two.
    const radius = Math.tan(Math.asin(1 / far)) / Math.tan((camera.fov / 2) * RAD);
    const top = (box.clientHeight / 2) * (1 - radius) - (camera.aspect > 1.1 ? 0 : box.clientHeight * 0.01);
    pointer.style.setProperty("--lead", `${Math.max(34, y - top + 10)}px`);
    box.parentElement.style.setProperty("--text", clamp(1 - near * 4, 0, 1));
  }

  function draw(now) {
    shared.time.value = still.matches ? 0 : now / 1000;
    // A big storm's ring sits south of the landing spot, so on the way down it moves north to stay in view.
    const edge = auroraEdge(shown);
    shared.edge.value = edge + (63 - edge) * ease(clamp(near / 0.6, 0, 1));
    shared.storm.value = clamp(-shown / FULL_STORM, 0, 1) ** 0.8;
    const over = sunOver(Date.now());
    shared.sun.value.copy(place(over.lat, over.lon));
    shared.daylight.value = 1 - ease(clamp(near / 0.5, 0, 1)); // night falls on the way down, to match the project's sky
    pose();
    renderer.render(scene, camera);
  }

  function tick(now) {
    if (signal.aborted || !canvas.isConnected) return;
    requestAnimationFrame(tick);
    if (!active || now - last < (flight ? 10 : FRAME_MS)) return;
    const step = Math.min(0.1, (now - last) / 1000);
    last = now;
    shown += (dst - shown) * (still.matches ? 1 : 1 - Math.exp(-step / 0.4));
    if (flight) {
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
      spin = righting.spin + righting.away * k;
      tilt = righting.tilt + (HOME.tilt - righting.tilt) * k;
      if (k === 1) righting = null;
    } else if (!dragging && !still.matches && now > idleUntil) {
      spin += step * 1.6;
    }
    draw(now);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (flight) return;
    righting = null;
    dragging = {x: e.clientX, y: e.clientY};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const scale = 110 / box.clientHeight;
    spin += (e.clientX - dragging.x) * scale;
    tilt = clamp(tilt + (e.clientY - dragging.y) * scale, 0, 72);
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
    show(on, at = near) {
      active = on;
      near = at;
      righting = null;
      if (at > 0) ({spin, tilt} = HOME); // come back out to the starting view
      if (on) resize();
    },
    // Turns the globe back to how it started.
    reset() {
      righting = {spin, tilt, away: ((HOME.spin - spin) % 360 + 540) % 360 - 180};
      idleUntil = performance.now() + 2500;
    },
    // Moves the camera toward 1 (at the aurora) or 0 (out in space), calling onStep with the position.
    // The trip ends early if onStep returns true.
    fly: (to, ms, onStep) => new Promise((done) => {
      // Allow a little longer when the globe has further to turn.
      const away = Math.abs(((LANDING.spin - spin) % 360 + 540) % 360 - 180);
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
