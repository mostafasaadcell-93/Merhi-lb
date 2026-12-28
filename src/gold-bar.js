/**
 * The 3D gold bar for the Merhi hero, in plain three.js (the same bar as the one first made for Sama Jewelry,
 * the sister house, struck with the Merhi name). Source file: it is bundled
 * with three.js into assets/js/gold-bar.js (see README), so the site ships one script and
 * needs nothing from a CDN.
 *
 * A minted 200 g bar, the kind a bullion house hands over in a sealed card: a mirror-polished
 * face, the name and the fineness standing up from it in frosted relief, a guilloche seal, a
 * lattice on the back. It stands on black glass and turns slowly, so the studio lights slide
 * across the mirror. Highlights bloom; the bar is reflected in the glass under it.
 *
 * It leans toward the pointer, can be spun by dragging and makes one full turn when tapped.
 * `playEntrance` is the short cinematic after the brand intro: the camera starts tight on the
 * name in the dark, the lights come up, and it pulls back while the bar turns to its pose.
 */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";

const BW = 2.05, BH = 3.5, BT = 0.15;      // bar: width, height, thickness. A real 1 oz minted bar is 24 x 41 x 1.7 mm; this keeps those proportions
const FLOOR = -BH / 2;                      // the glass it stands on
const ROOM = 0x0a0716;                      // the dark of the room; the page shows through the canvas edges
const ROOM_GAIN = 3.1;
const REST_YAW = -0.2;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 4);
const smooth = (a, b, t) => { t = clamp01((t - a) / (b - a)); return t * t * (3 - 2 * t); };
const canvasOf = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

/* ------------------------------------------------------------------ the studio */

/** A soft-edged light card for the environment: bright in the middle, feathered to nothing. */
function cardTexture(feather) {
  const s = 128, c = canvasOf(s, s), g = c.getContext("2d");
  const img = g.createImageData(s, s);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const dx = Math.min(x, s - 1 - x) / (s * feather), dy = Math.min(y, s - 1 - y) / (s * feather);
    const a = Math.min(1, dx) * Math.min(1, dy), v = Math.round(255 * a * a * (3 - 2 * a));
    const i = (y * s + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(c);
}

/** A dark showroom with softboxes, baked once into an environment map. Mirror gold shows what it sees, so this is the look. */
function studio(renderer) {
  const room = new THREE.Scene();
  const c = canvasOf(4, 256), g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 256);
  [[0, "#10141f"], [0.34, "#3a3122"], [0.47, "#a9834a"], [0.53, "#3b2c18"], [0.6, "#07090e"], [1, "#020305"]].forEach(([s, col]) => grad.addColorStop(s, col));
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const dome = new THREE.CanvasTexture(c); dome.colorSpace = THREE.SRGBColorSpace;
  room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), new THREE.MeshBasicMaterial({ map: dome, side: THREE.BackSide })));
  const soft = cardTexture(0.34), crisp = cardTexture(0.12);
  const card = (w, h, pos, color, k, tex = soft) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); room.add(m);
  };
  card(30, 26, [6, 10, 26], "#ffdca8", 0.9);            // the big front card: what the mirror face shows at rest
  card(22, 12, [0, 24, 6], "#fff3df", 1.9);             // overhead softbox
  card(2.2, 34, [-19, 4, 12], "#fff6e6", 4.0, crisp);   // tall strips left and right: the long lines of light
  card(1.8, 30, [21, 6, 9], "#fff1d6", 3.6, crisp);     // that slide across the gold as it turns
  card(0.8, 30, [-9, 8, 22], "#fff4dc", 3.4, crisp);
  card(16, 10, [-4, 6, -24], "#ffb463", 2.2);           // warm light from behind, for the far edge
  card(26, 8, [0, -9, 20], "#b9813c", 0.9);             // low bounce off the floor
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(room, 0.006).texture;
  pm.dispose();
  return env;
}

function radial(stops, size = 256) {
  const c = canvasOf(size, size), g = c.getContext("2d");
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([s, col]) => grad.addColorStop(s, col));
  g.fillStyle = grad; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------------ the struck faces */

/**
 * Draws a face twice, once as a height map (white stands up from the mirror field) and once as a
 * roughness map (relief is frosted, the field is a mirror), then turns the height into a normal map.
 */
function strike(renderer, w, h, draw) {
  const hc = canvasOf(w, h), rc = canvasOf(w, h), hg = hc.getContext("2d"), rg = rc.getContext("2d");
  hg.fillStyle = "#000"; hg.fillRect(0, 0, w, h);
  rg.fillStyle = "rgb(13,13,13)"; rg.fillRect(0, 0, w, h);               // mirror field: roughness 0.05
  draw(hg, (lift) => { const v = Math.round(255 * lift); return `rgb(${v},${v},${v})`; });
  draw(rg, (lift, rough) => { const v = Math.round(255 * rough); return `rgb(${v},${v},${v})`; });
  // height -> float, softened a little so every edge has a slope (the bevel of a real die)
  const src = hg.getImageData(0, 0, w, h).data, n = w * h;
  let a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = src[i * 4] / 255;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; b[i] = (a[i - (x > 0)] + a[i] + a[i + (x < w - 1)]) / 3; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; a[i] = (b[i - (y > 0 ? w : 0)] + b[i] + b[i + (y < h - 1 ? w : 0)]) / 3; }
  }
  const nc = canvasOf(w, h), ng = nc.getContext("2d"), out = ng.createImageData(w, h), k = 3.2;
  const rough = rg.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const dx = (a[i - (x > 0)] - a[i + (x < w - 1)]) * k, dy = (a[i + (y < h - 1 ? w : 0)] - a[i - (y > 0 ? w : 0)]) * k;
    const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), o = i * 4;
    const satin = Math.max(rough.data[o], Math.min(112, Math.sqrt(dx * dx + dy * dy) * 170));
    rough.data[o] = rough.data[o + 1] = rough.data[o + 2] = satin;
    out.data[o] = (dx * l * 0.5 + 0.5) * 255; out.data[o + 1] = (dy * l * 0.5 + 0.5) * 255; out.data[o + 2] = (l * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
  }
  ng.putImageData(out, 0, 0); rg.putImageData(rough, 0, 0);
  const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); t.colorSpace = THREE.NoColorSpace; return t; };
  return { normalMap: tex(nc), roughnessMap: tex(rc) };
}

// the site's type: San Francisco where the device has it, Inter elsewhere
const SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Helvetica Neue", Arial, sans-serif', SERIF = SANS;
function spaced(g, w, text, y, font, track) {
  g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
  const chars = [...text], widths = chars.map((ch) => g.measureText(ch).width);
  const total = widths.reduce((p, q) => p + q, 0) + track * (chars.length - 1);
  let x = (w - total) / 2;
  chars.forEach((ch, i) => { g.fillText(ch, x + widths[i] / 2, y); x += widths[i] + track; });
}
const roundRect = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

/**
 * The raised rim. Its inner edge is a wide, gentle chamfer drawn in steps (the blur in strike() melts them together),
 * not a one-texel step: on a mirror, a hairline slope shimmers and breaks into dashes as the bar turns.
 */
function rim(g, ink) {
  const w = g.canvas.width, h = g.canvas.height, edge = w * 0.046, band = w * 0.02, N = 14;
  g.fillStyle = ink(1, 0.09); roundRect(g, 0, 0, w, h, w * 0.075); g.fill();
  for (let i = 1; i <= N; i++) {
    const t = i / N, o = edge + band * t;
    g.fillStyle = ink(1 - t, t < 1 ? 0.2 : 0.05); roundRect(g, o, o, w - 2 * o, h - 2 * o, Math.max(2, w * 0.05 - band * t)); g.fill();
  }
}
/** Front: rim, name, guilloche seal, weight, fineness, serial. */
function frontFace(weight, name, sub, serial) {
  return (g, ink) => {
    const w = g.canvas.width, h = g.canvas.height, FROST = 0.46, POLISH = 0.09;
    // the raised, polished rim and a fine frosted line inside it
    rim(g, ink);
    g.fillStyle = ink(1, FROST);
    spaced(g, w, name, h * 0.16, `600 ${Math.round(w * 0.15)}px ${SERIF}`, w * 0.046);
    spaced(g, w, sub, h * 0.226, `500 ${Math.round(w * 0.037)}px ${SANS}`, w * 0.021);
    // the seal: a ring of fine rays round a polished boss
    const cx = w / 2, cy = h * 0.452, R = w * 0.265;
    g.strokeStyle = ink(1, POLISH); g.lineWidth = w * 0.011; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = ink(0.75, FROST); g.lineWidth = w * 0.0035; g.beginPath(); g.arc(cx, cy, R * 0.92, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = ink(0.85, 0.3); g.lineWidth = w * 0.0042; g.lineCap = "round";
    const RAYS = 96;
    for (let i = 0; i < RAYS; i++) {
      const ang = (i / RAYS) * Math.PI * 2, r0 = R * (i % 2 ? 0.47 : 0.41), r1 = R * (i % 4 === 0 ? 0.88 : i % 2 ? 0.78 : 0.84);
      g.beginPath(); g.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0); g.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1); g.stroke();
    }
    g.fillStyle = ink(1, POLISH); g.beginPath(); g.arc(cx, cy, R * 0.36, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink(0.35, FROST); g.beginPath(); g.arc(cx, cy, R * 0.31, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink(1, POLISH); g.font = `600 ${Math.round(R * 0.3)}px ${SERIF}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Au", cx, cy + R * 0.01);
    g.fillStyle = ink(1, FROST);
    spaced(g, w, weight, h * 0.69, `500 ${Math.round(w * 0.15)}px ${SANS}`, w * 0.012);
    g.fillRect(w * 0.36, h * 0.742, w * 0.28, Math.max(2, w * 0.004));
    spaced(g, w, "FINE GOLD", h * 0.787, `500 ${Math.round(w * 0.058)}px ${SANS}`, w * 0.03);
    spaced(g, w, "999.9", h * 0.842, `500 ${Math.round(w * 0.076)}px ${SANS}`, w * 0.02);
    spaced(g, w, "SAIDA  LEBANON", h * 0.892, `500 ${Math.round(w * 0.036)}px ${SANS}`, w * 0.022);
    spaced(g, w, serial, h * 0.93, `500 ${Math.round(w * 0.034)}px ${SANS}`, w * 0.014);
  };
}
/** Back: a lattice of fine lines, the name in a plate. */
function backFace(name) {
  return (g, ink) => {
    const w = g.canvas.width, h = g.canvas.height, FROST = 0.42, POLISH = 0.09;
    rim(g, ink);
    g.save(); roundRect(g, w * 0.07, w * 0.07, w - w * 0.14, h - w * 0.14, w * 0.035); g.clip();
    g.strokeStyle = ink(0.8, FROST); g.lineWidth = w * 0.0038;
    const step = w * 0.058;
    for (let d = -h; d < w + h; d += step) { g.beginPath(); g.moveTo(d, 0); g.lineTo(d + h * 0.58, h); g.stroke(); g.beginPath(); g.moveTo(d, 0); g.lineTo(d - h * 0.58, h); g.stroke(); }
    g.restore();
    g.fillStyle = ink(1, POLISH); roundRect(g, w * 0.2, h * 0.455, w * 0.6, h * 0.09, w * 0.02); g.fill();
    g.fillStyle = ink(0.25, FROST); roundRect(g, w * 0.212, h * 0.455 + w * 0.012, w * 0.576, h * 0.09 - w * 0.024, w * 0.014); g.fill();
    g.fillStyle = ink(1, POLISH); spaced(g, w, name, h * 0.502, `600 ${Math.round(w * 0.074)}px ${SERIF}`, w * 0.04);
  };
}

/* ------------------------------------------------------------------ the bar */

/** A slab with rounded corners and a small rolled edge; front, back and sides keep their own material. */
function barGeometry() {
  const r = 0.15, bevel = 0.028, x = BW / 2 - bevel, y = BH / 2 - bevel;
  const s = new THREE.Shape();
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  const ex = new THREE.ExtrudeGeometry(s, { depth: BT - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 6, curveSegments: 28 });
  ex.translate(0, 0, -(BT - bevel * 2) / 2);
  const P = ex.attributes.position, tri = P.count / 3, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), fn = new THREE.Vector3();
  const parts = [[], [], []], zf = BT / 2 - 1e-4;
  for (let t = 0; t < tri; t++) {
    a.fromBufferAttribute(P, t * 3); b.fromBufferAttribute(P, t * 3 + 1); c.fromBufferAttribute(P, t * 3 + 2);
    const which = a.z > zf && b.z > zf && c.z > zf ? 0 : a.z < -zf && b.z < -zf && c.z < -zf ? 1 : 2;
    parts[which].push([a.clone(), b.clone(), c.clone()]);
  }
  // side walls and the rolled edge: smooth normals, averaged over every vertex that shares a place
  const sums = new Map(), key = (p) => `${Math.round(p.x * 2e3)},${Math.round(p.y * 2e3)},${Math.round(p.z * 2e3)}`;
  for (const [p, q, s3] of parts[2]) { fn.subVectors(q, p).cross(c.subVectors(s3, p)); for (const v of [p, q, s3]) { const k = key(v), m = sums.get(k); if (m) m.add(fn); else sums.set(k, fn.clone()); } }
  const pos = [], nor = [], uv = [], geo = new THREE.BufferGeometry();
  let start = 0;
  parts.forEach((list, gi) => {
    for (const t of list) for (const v of t) {
      pos.push(v.x, v.y, v.z);
      if (gi === 2) { const m = fn.copy(sums.get(key(v))).normalize(); nor.push(m.x, m.y, m.z); uv.push(v.x, v.y); }
      else { nor.push(0, 0, gi === 0 ? 1 : -1); const u = (v.x + BW / 2) / BW; uv.push(gi === 0 ? u : 1 - u, (v.y + BH / 2) / BH); }
    }
    geo.addGroup(start, list.length * 3, gi); start += list.length * 3;
  });
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

export async function createGoldBar(canvas, stage, opts = {}) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = Math.min(window.innerWidth, window.innerHeight) < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  const pr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.debug.checkShaderErrors = false; // production: skip the shader log check (Windows prints harmless compiler warnings there), and start faster

  const scene = new THREE.Scene();
  const room = new THREE.Color(opts.room ?? ROOM).multiplyScalar(opts.roomGain ?? ROOM_GAIN); // lifted so that, after tone mapping, it lands on the page colour
  scene.background = room;
  scene.environment = studio(renderer);
  scene.environmentIntensity = 1;
  const camera = new THREE.PerspectiveCamera(24, 1, 0.5, 90);
  const key = new THREE.DirectionalLight(0xfff0dd, 1.6); key.position.set(-5, 8, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc27a, 1.2); rim.position.set(6, 4, -7); scene.add(rim);

  try { await Promise.all([document.fonts.load(`600 80px ${SANS}`), document.fonts.load(`500 40px ${SANS}`), document.fonts.load(`400 40px ${SANS}`)]); } catch (e) { /* system faces stand in */ }
  const tw = phone ? 1280 : 1536, th = Math.round(tw * BH / BW);
  const GOLD = { color: 0xffc45e, metalness: 1, roughness: 1, envMapIntensity: 1.1 };
  const front = new THREE.MeshPhysicalMaterial({ ...GOLD, ...strike(renderer, tw, th, frontFace(opts.weight || "1 oz", opts.name || "MERHI", opts.sub || "PRECIOUS METALS", opts.serial || "No. MT 000247")), normalScale: new THREE.Vector2(1, 1) });
  const back = new THREE.MeshPhysicalMaterial({ ...GOLD, ...strike(renderer, tw >> 1, th >> 1, backFace(opts.name || "MERHI")), normalScale: new THREE.Vector2(1, 1) });
  const side = new THREE.MeshPhysicalMaterial({ ...GOLD, roughness: 0.14 });
  const geo = barGeometry();

  // spin (yaw) holds the bar and its mirror image under the glass
  const spin = new THREE.Group(); scene.add(spin);
  const bar = new THREE.Mesh(geo, [front, back, side]); spin.add(bar);
  const under = new THREE.Group(); under.scale.y = -1; under.position.y = FLOOR * 2; spin.add(under);
  under.add(new THREE.Mesh(geo, [front, back, side]));

  // the black glass: clear near the foot of the bar, so the reflection shows, closing to the dark of the room
  const flat = (w, h, map, extra) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, ...extra }));
  const glass = flat(26, 26, radial([[0, "rgba(255,255,255,0.56)"], [0.09, "rgba(255,255,255,0.72)"], [0.2, "rgba(255,255,255,0.95)"], [0.3, "rgba(255,255,255,1)"], [1, "rgba(255,255,255,1)"]]), { color: room });
  glass.rotation.x = -Math.PI / 2; glass.position.y = FLOOR; glass.renderOrder = 2; scene.add(glass);
  const pool = flat(11, 11, radial([[0, "rgba(255,186,92,0.5)"], [0.3, "rgba(214,150,60,0.13)"], [1, "rgba(0,0,0,0)"]]), { blending: THREE.AdditiveBlending });
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, FLOOR + 0.005, 0.3); pool.scale.set(1, 0.42, 1); pool.renderOrder = 3; scene.add(pool);
  // a breath of warm light on the wall behind, computed per pixel (a stretched 8-bit gradient would show rings)
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.4), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 vUv; void main(){ float d = clamp(1.0 - length(vUv - 0.5) * 2.0, 0.0, 1.0); float a = d * d * (3.0 - 2.0 * d); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; gl_FragColor = vec4(vec3(0.085, 0.048, 0.016) * a * a + n * 0.0012 * a, 1.0); }"
  }));
  halo.position.set(0, 2.05, -6); // its lower edge dies away just above the floor line, so there is no horizon scene.add(halo);

  // gold dust, soft and out of focus, near and far
  const N = phone ? 70 : 110, dust = new Float32Array(N * 3), speed = new Float32Array(N);
  for (let i = 0; i < N; i++) { dust[i * 3] = (Math.random() - 0.5) * 13; dust[i * 3 + 1] = FLOOR + Math.random() * 8; dust[i * 3 + 2] = (Math.random() - 0.5) * 9 - 0.5; speed[i] = 0.06 + Math.random() * 0.2; }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute("position", new THREE.BufferAttribute(dust, 3));
  const dustMat = new THREE.PointsMaterial({ size: 0.07, map: radial([[0, "rgba(255,240,205,1)"], [0.35, "rgba(240,200,120,0.55)"], [1, "rgba(0,0,0,0)"]], 64), color: new THREE.Color(0xffe2a8).multiplyScalar(1.6), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending });
  const dustPoints = new THREE.Points(dustGeo, dustMat); dustPoints.renderOrder = 4; scene.add(dustPoints);

  // post: multisampled HDR frame, bloom on what is truly bright, then tone mapping
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(pr);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.22, 0.7, 1.5); // only what is brighter than white glows
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  // a grain finer than the eye, so the slow fall of light into the dark never shows as steps
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D tDiffuse; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ vec4 c = texture2D(tDiffuse, vUv); float n = h(gl_FragCoord.xy) + h(gl_FragCoord.xy + 17.31) - 1.0; gl_FragColor = vec4(c.rgb + n / 255.0, c.a); }"
  }));

  // framing: the bar always fits its stage
  const cam = { pos: new THREE.Vector3(), target: new THREE.Vector3(0, -0.3, 0) }, view = { w: 0, h: 0 };
  const frame = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    if (w !== view.w || Math.abs(h - view.h) > 2) { view.w = w; view.h = h; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max((BH * 0.5) / (t * 0.56), (BW * 0.5) / (t * camera.aspect * 0.5));
    cam.pos.set(0, dist * 0.085, dist);
  };
  frame();
  const ro = new ResizeObserver(frame); ro.observe(stage);

  // state
  const pose = { yaw: REST_YAW };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let dragYaw = 0, dragVel = 0, dragging = false, moved = 0, lastX = 0, lastTurn = 0;
  let entrance = null, entered = reduce, turn = null, turnBase = 0, showing = false, disposed = false, raf = 0, onScreen = true;
  const onMove = (e) => {
    const r = stage.getBoundingClientRect();
    pointer.x = clamp01((e.clientX - r.left) / r.width) * 2 - 1; pointer.y = clamp01((e.clientY - r.top) / r.height) * 2 - 1;
    if (dragging) { const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); dragYaw += dx * 0.011; dragVel = dx * 0.011; lastTurn = performance.now(); }
  };
  const onDown = (e) => { if (!entered) return; dragging = true; moved = 0; lastX = e.clientX; };
  const onUp = () => { if (!dragging) return; dragging = false; if (moved < 6) tap(); };
  window.addEventListener("pointermove", onMove, { passive: true });
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);

  /** One full turn, so the lights run across both faces. */
  function tap() {
    if (!entered || turn) return;
    turn = { t0: performance.now(), dur: reduce ? 1 : 1700 };
    opts.onTap?.();
  }

  const lookFrom = new THREE.Vector3(), lookAt = new THREE.Vector3();
  const closeFrom = new THREE.Vector3(0.7, BH * 0.3, 4.4), closeAt = new THREE.Vector3(0, BH * 0.27, 0);
  function applyEntrance(p) {
    const e = easeInOut(p);
    lookFrom.lerpVectors(closeFrom, cam.pos, e); lookAt.lerpVectors(closeAt, cam.target, e);
    pose.yaw = THREE.MathUtils.lerp(0.5, REST_YAW, easeInOut(smooth(0.1, 1, p)));
    renderer.toneMappingExposure = THREE.MathUtils.lerp(0.02, 1, easeInOut(smooth(0, 0.7, p)));
    dustMat.opacity = 0.7 * smooth(0.35, 0.9, p);
    pool.material.opacity = smooth(0.3, 0.9, p);
  }
  function settle() { entrance = null; entered = true; showing = true; renderer.toneMappingExposure = 1; dustMat.opacity = 0.7; pool.material.opacity = 1; pose.yaw = REST_YAW; }
  function playEntrance(onProgress) {
    return new Promise((done) => {
      if (reduce) { settle(); onProgress?.(1); done(); return; }
      entered = false; showing = true;
      entrance = { t0: performance.now(), dur: 3400, onProgress, done };
      applyEntrance(0);
    });
  }

  function draw(now, dt) {
    frame();
    const r = stage.getBoundingClientRect();
    const away = entered ? clamp01(-r.top / Math.max(1, r.height)) : 0;
    if (entrance) {
      const p = clamp01((now - entrance.t0) / entrance.dur);
      applyEntrance(p); entrance.onProgress?.(p);
      if (p >= 1) { const d = entrance.done; settle(); d(); }
    } else { lookFrom.copy(cam.pos); lookAt.copy(cam.target); }
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3); pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);
    if (!dragging) { dragYaw += dragVel; dragVel *= Math.pow(0.02, dt); if (now - lastTurn > 2600) dragYaw += (Math.round(dragYaw / (Math.PI * 2)) * Math.PI * 2 - dragYaw) * Math.min(1, dt * 1.6); }
    const t = now / 1000, live = entered ? 1 : 0;
    if (turn) { const p = clamp01((now - turn.t0) / turn.dur); turnBase = easeInOut(p) * Math.PI * 2; if (p >= 1) { turn = null; turnBase = 0; } }
    spin.rotation.y = pose.yaw + dragYaw + turnBase + live * (Math.sin(t * 0.3) * 0.3 + pointer.sx * 0.2) + away * 1.3;
    scene.environmentRotation.y = live * Math.sin(t * 0.21) * 0.22;   // the room drifts a little, so the mirror is never still
    lookFrom.y += live * pointer.sy * -0.25;
    camera.position.copy(lookFrom); camera.lookAt(lookAt);
    for (let i = 0; i < N; i++) { dust[i * 3 + 1] += speed[i] * dt; if (dust[i * 3 + 1] > FLOOR + 8) dust[i * 3 + 1] = FLOOR; }
    dustGeo.attributes.position.needsUpdate = true;
    canvas.style.opacity = String(1 - smooth(0.45, 0.98, away));
    composer.render(dt);
  }
  const clock = new THREE.Clock();
  function tick(now) {
    raf = 0;
    if (disposed) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (showing && onScreen && !document.hidden) draw(now, dt);
    raf = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; }, { rootMargin: "120px" });
  io.observe(stage);
  composer.render(0); // compile before the first visible frame
  raf = requestAnimationFrame(tick);

  return {
    playEntrance, settle, tap,
    /** A still of the bar at rest, as a data URL (used to make the stand-in picture). */
    /** Draw one still frame at a given turn (used for checking the lighting and for stills). */
    still(yaw = REST_YAW) { settle(); pointer.sx = pointer.sy = pointer.x = pointer.y = 0; dragYaw = yaw - REST_YAW; dragVel = 0; lastTurn = Infinity; showing = false; draw(0, 0); },
    snapshot(type = "image/webp", q = 0.92) { settle(); pointer.sx = pointer.sy = 0; dragYaw = 0; draw(0, 0); return canvas.toDataURL(type, q); },
    dispose() { disposed = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onUp); composer.dispose(); renderer.dispose(); }
  };
}

// hand the factory to the page script (a classic script) and say it is here
window.MT = window.MT || {};
window.MT.createGoldBar = createGoldBar;
window.dispatchEvent(new Event("mt-bar-code"));
