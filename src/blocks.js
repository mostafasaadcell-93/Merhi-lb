/**
 * The two blocks in the Merhi hero, in plain three.js. Source file: it is bundled with three.js into
 * assets/js/blocks.js (see README), so the site ships one script and needs nothing from a CDN.
 *
 * A cast kilo bar of gold and one of silver, the brick shape a bullion house stacks in its vault: a tapered
 * block with rolled edges, a satin cast skin, and the house name, fineness and weight struck into the top.
 * One block is on show at a time, lying on black glass under studio lights. `show(i)` swaps it for the
 * other: the block on show spins down into the glass, the lights sweep, the next one spins up. The scene,
 * the lights and the swap are the ones first built for Sama Jewelry, the sister house.
 *
 * The block leans toward the pointer, can be spun by dragging and makes one full turn when tapped.
 * `playEntrance` is the short cinematic after the brand intro: the camera starts close over the stamp in
 * the dark, the lights come up, and it pulls back while the block turns to its pose.
 */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const BL = 3.3, BD = 1.56, BH = 0.8, TL = 2.78, TD = 1.04, RAD = 0.085; // block: base length and depth, height, top length and depth, edge radius
const H = 3.35;                             // the height the scene is composed to (world units)
const FLOOR = -H / 2;                       // the glass the block lies on
const ROOM = 0x0a0716;                      // the dark of the room; the page shows through the canvas edges
const ROOM_GAIN = 3.1;
const EL = 0.6;                             // how high the camera stands over the block (radians), so the stamp reads
const TAU = Math.PI * 2;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t) => t * t * t;
const easeOut = (t) => 1 - Math.pow(1 - t, 4);
const easeOutBack = (t) => { const c = 1.35; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const smooth = (a, b, t) => { t = clamp01((t - a) / (b - a)); return t * t * (3 - 2 * t); };
const canvasOf = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** A repeatable random stream, so the frosting and the lattice are the same on every visit. */
const stream = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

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

/** A dark showroom with softboxes, baked once into an environment map. Polished gold shows what it sees, so this is the look. */
function studio(renderer, cool) {
  const room = new THREE.Scene();
  const c = canvasOf(4, 256), g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 256);
  (cool ? [[0, "#10141f"], [0.34, "#2a2f3b"], [0.47, "#8d99ad"], [0.53, "#262b36"], [0.6, "#07090e"], [1, "#020305"]]
    : [[0, "#10141f"], [0.34, "#3a3122"], [0.47, "#a9834a"], [0.53, "#3b2c18"], [0.6, "#07090e"], [1, "#020305"]]).forEach(([s, col]) => grad.addColorStop(s, col));
  g.fillStyle = grad; g.fillRect(0, 0, 4, 256);
  const dome = new THREE.CanvasTexture(c); dome.colorSpace = THREE.SRGBColorSpace;
  room.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), new THREE.MeshBasicMaterial({ map: dome, side: THREE.BackSide })));
  const soft = cardTexture(0.34), crisp = cardTexture(0.12);
  // the silver room has the same lamps with daylight tubes in them
  const COOL = { "#ffdca8": "#e6eeff", "#fff3df": "#ffffff", "#fff6e6": "#f3f8ff", "#fff1d6": "#eef5ff", "#fff4dc": "#f6faff", "#ffb463": "#8fb6ff", "#b9813c": "#6c7d9c" };
  const card = (w, h, pos, color, k, tex = soft) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cool ? COOL[color] : color).multiplyScalar(k), map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); room.add(m);
  };
  card(30, 26, [6, 10, 26], "#ffdca8", 0.9);            // the big front card
  card(22, 12, [0, 24, 6], "#fff3df", 1.9);             // overhead softbox
  card(2.2, 34, [-19, 4, 12], "#fff6e6", 4.0, crisp);   // tall strips left and right: the long lines of light
  card(1.8, 30, [21, 6, 9], "#fff1d6", 3.6, crisp);     // that slide across the gold as it turns
  card(0.8, 30, [-9, 8, 22], "#fff4dc", 3.4, crisp);
  card(16, 10, [-4, 6, -24], "#ffb463", 2.2);           // warm light from behind, for the far edge
  card(26, 8, [0, -9, 20], "#b9813c", 0.9);             // low bounce off the floor
  card(34, 15, [1, 17, -23], "#ffdca8", 1.25);          // a high card behind: it is what the top of a lying block mirrors, so the stamp reads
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

/* ------------------------------------------------------------------ surface finishes */

const dataTexture = (renderer, cv, repeat) => {
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};


// the site's type: San Francisco where the device has it, Inter elsewhere
const SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Helvetica Neue", Arial, sans-serif';

/* ------------------------------------------------------------------ the cast skin and the stamp */

/** The skin of a cast bar: slow waves and a fine grain, as a normal map that tiles. */
function grain(renderer, size = 256) {
  const rnd = stream(9), a = new Float32Array(size * size), sm = (t) => t * t * (3 - 2 * t);
  for (const [cells, amp] of [[3, 1], [7, 0.35], [128, 0.012]]) {
    const g = new Float32Array(cells * cells).map(() => rnd());
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = (x / size) * cells, fy = (y / size) * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
      a[y * size + x] += amp * ((g[y0 * cells + x0] * (1 - tx) + g[y0 * cells + x1] * tx) * (1 - ty) + (g[y1 * cells + x0] * (1 - tx) + g[y1 * cells + x1] * tx) * ty);
    }
  }
  const nc = canvasOf(size, size), ng = nc.getContext("2d"), out = ng.createImageData(size, size), W = (v) => (v + size) % size, k = 3;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (a[y * size + W(x - 1)] - a[y * size + W(x + 1)]) * k, dy = (a[W(y + 1) * size + x] - a[W(y - 1) * size + x]) * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), o = (y * size + x) * 4;
    out.data[o] = (dx * l * 0.5 + 0.5) * 255; out.data[o + 1] = (dy * l * 0.5 + 0.5) * 255; out.data[o + 2] = (l * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
  }
  ng.putImageData(out, 0, 0);
  return dataTexture(renderer, nc, true);
}

/**
 * The struck top. `draw` is run twice, once for depth (grey is the face, darker is pressed in) and once for
 * finish (the face is satin, the floor of a stamp is matte), then the depth becomes a normal map.
 */
function struck(renderer, w, h, draw, rough) {
  const hc = canvasOf(w, h), rc = canvasOf(w, h), hg = hc.getContext("2d"), rg = rc.getContext("2d"), FACE = 0.6;
  const grey = (v) => { const c = Math.round(255 * v); return `rgb(${c},${c},${c})`; };
  hg.fillStyle = grey(FACE); hg.fillRect(0, 0, w, h); rg.fillStyle = grey(rough); rg.fillRect(0, 0, w, h);
  // the skin of the pour: soft rises and hollows, kept away from the edge so the plate meets the block without a seam
  const rnd = stream(41);
  for (let i = 0; i < 140; i++) {
    const r = (0.05 + rnd() * 0.1) * w, x = r + rnd() * (w - 2 * r), y = r + rnd() * (h - 2 * r), up = rnd() < 0.5, gr = hg.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, up ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)"); gr.addColorStop(1, up ? "rgba(255,255,255,0)" : "rgba(0,0,0,0)");
    hg.fillStyle = gr; hg.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  draw(hg, (level) => grey(FACE * level));
  draw(rg, (level, finish) => grey(finish));
  const src = hg.getImageData(0, 0, w, h).data, n = w * h;
  let a = new Float32Array(n), b = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = src[i * 4] / 255;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; b[i] = (a[i - (x > 0)] + a[i] + a[i + (x < w - 1)]) / 3; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; a[i] = (b[i - (y > 0 ? w : 0)] + b[i] + b[i + (y < h - 1 ? w : 0)]) / 3; }
  }
  const nc = canvasOf(w, h), ng = nc.getContext("2d"), out = ng.createImageData(w, h), k = 3.4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = i * 4;
    const dx = (a[i - (x > 0)] - a[i + (x < w - 1)]) * k, dy = (a[i + (y < h - 1 ? w : 0)] - a[i - (y > 0 ? w : 0)]) * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
    out.data[o] = (dx * l * 0.5 + 0.5) * 255; out.data[o + 1] = (dy * l * 0.5 + 0.5) * 255; out.data[o + 2] = (l * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
  }
  ng.putImageData(out, 0, 0);
  return { normalMap: dataTexture(renderer, nc), roughnessMap: dataTexture(renderer, rc) };
}

function spaced(g, cx, text, y, font, track) {
  g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
  const chars = [...text], widths = chars.map((ch) => g.measureText(ch).width), total = widths.reduce((p, q) => p + q, 0) + track * (chars.length - 1);
  let x = cx - total / 2;
  chars.forEach((ch, i) => { g.fillText(ch, x + widths[i] / 2, y); x += widths[i] + track; });
}

/** What is struck into the top: the assay seal, the house name, the metal and its fineness, the weight, the bar number. */
function face(o) {
  return (g, ink) => {
    const w = g.canvas.width, h = g.canvas.height, DEEP = 0.2, MATTE = 0.58;
    g.fillStyle = g.strokeStyle = ink(DEEP, MATTE); g.lineCap = "round";
    // the seal, left: a ring of rays round the symbol
    const sx = h * 0.5, cy = h * 0.5, R = h * 0.3;
    g.lineWidth = h * 0.02; g.beginPath(); g.arc(sx, cy, R, 0, Math.PI * 2); g.stroke();
    g.lineWidth = h * 0.008; g.beginPath(); g.arc(sx, cy, R * 0.86, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, r0 = R * (i % 2 ? 0.5 : 0.44), r1 = R * 0.78; g.beginPath(); g.moveTo(sx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(sx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.stroke(); }
    g.font = `600 ${Math.round(R * 0.5)}px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.symbol, sx, cy + R * 0.02);
    // the name and the metal, centre
    const cx = w * 0.5;
    spaced(g, cx, o.name, h * 0.27, `700 ${Math.round(h * 0.25)}px ${SANS}`, h * 0.058);
    g.fillRect(cx - h * 0.42, h * 0.435, h * 0.84, Math.max(2, h * 0.012));
    spaced(g, cx, o.metal, h * 0.565, `600 ${Math.round(h * 0.115)}px ${SANS}`, h * 0.045);
    spaced(g, cx, o.fine, h * 0.735, `600 ${Math.round(h * 0.15)}px ${SANS}`, h * 0.04);
    spaced(g, cx, o.serial, h * 0.895, `500 ${Math.round(h * 0.07)}px ${SANS}`, h * 0.022);
    // the weight, right, in its own frame
    const wx = w - h * 0.5, fw = h * 0.58, fh = h * 0.56;
    g.lineWidth = h * 0.016; g.beginPath(); g.roundRect(wx - fw / 2, cy - fh / 2, fw, fh, h * 0.06); g.stroke();
    spaced(g, wx, o.weight, cy - fh * 0.1, `700 ${Math.round(h * 0.19)}px ${SANS}`, h * 0.01);
    spaced(g, wx, o.unit, cy + fh * 0.27, `600 ${Math.round(h * 0.085)}px ${SANS}`, h * 0.04);
  };
}

/* ------------------------------------------------------------------ the blocks */

/** A cast bar: a box with rolled edges, drawn in toward the top. It rests with its base on y = 0. */
function blockGeometry() {
  let g = new RoundedBoxGeometry(BL, BH, BD, 5, RAD);
  g.deleteAttribute("normal"); g.deleteAttribute("uv");
  g = mergeVertices(g, 1e-4);
  const P = g.attributes.position, uv = new Float32Array(P.count * 2), mix = THREE.MathUtils.lerp;
  for (let i = 0; i < P.count; i++) {
    const t = P.getY(i) / BH + 0.5, x = P.getX(i) * mix(1, TL / BL, t), y = P.getY(i) + BH / 2, z = P.getZ(i) * mix(1, TD / BD, t);
    P.setXYZ(i, x, y, z);
    uv[i * 2] = x * 0.31 + z * 0.53 + y * 0.19; uv[i * 2 + 1] = y * 0.67 + z * 0.29 - x * 0.13;   // one slanted projection: the grain has no seam anywhere
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function makeBlocks(renderer, phone, opts) {
  const geo = blockGeometry(), skin = grain(renderer);
  const pl = (BL - 2 * RAD) * (TL / BL) * 0.994, pd = (BD - 2 * RAD) * (TD / BD) * 0.994;      // the flat of the top
  const tw = phone ? 1024 : 1536, th = Math.round((tw * pd) / pl), plate = new THREE.PlaneGeometry(pl, pd);
  const make = (m, o) => {
    const block = new THREE.Group(), ROUGH = m.rough;
    const metal = { color: m.color, metalness: 1, envMapIntensity: m.env };
    const body = new THREE.MeshPhysicalMaterial({ ...metal, roughness: ROUGH, normalMap: skin, normalScale: new THREE.Vector2(0.16, 0.16) });
    const top = new THREE.MeshPhysicalMaterial({ ...metal, roughness: 1, ...struck(renderer, tw, th, face({ name: opts.name || "MERHI", serial: opts.serial || "No. MT 000247", ...o }), ROUGH), normalScale: new THREE.Vector2(1, 1) });
    block.add(new THREE.Mesh(geo, body));
    const p = new THREE.Mesh(plate, top); p.rotation.x = -Math.PI / 2; p.position.y = BH + 0.0016; block.add(p);
    block.position.y = FLOOR;
    return block;
  };
  // yaw: the angle each block rests at. w, h: the box the camera frames. up: where the camera looks, above the floor.
  // tint: the glow on the wall behind. glow: the light the block throws on the glass.
  return [
    { group: make({ color: 0xffc45e, rough: 0.2, env: 1.15 }, { symbol: "Au", metal: "FINE GOLD", fine: "999.9", weight: "1000", unit: "GRAMS" }), yaw: 0.46, w: 3.9, h: 2.0, up: 0.34, room: 0, tint: 0x8a4a1c, glow: 0xffba5c },
    { group: make({ color: 0xf1f3f6, rough: 0.2, env: 1 }, { symbol: "Ag", metal: "FINE SILVER", fine: "999.0", weight: "1000", unit: "GRAMS" }), yaw: 0.46, w: 3.9, h: 2.0, up: 0.34, room: 1, tint: 0x2a4470, glow: 0xc9dbff }
  ];
}

/* ------------------------------------------------------------------ the scene */
export async function createBlocks(canvas, stage, opts = {}) {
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
  const room = new THREE.Color(ROOM).multiplyScalar(opts.roomGain ?? ROOM_GAIN); // lifted so that, after tone mapping, it lands on the page colour
  scene.background = room;
  const rooms = [studio(renderer, false), studio(renderer, true)];   // warm lamps for gold, daylight for silver
  scene.environment = rooms[0];
  scene.environmentIntensity = 1;
  const camera = new THREE.PerspectiveCamera(24, 1, 0.5, 90);
  const key = new THREE.DirectionalLight(0xfff0dd, 1.6); key.position.set(-5, 8, 8); scene.add(key);
  const back = new THREE.DirectionalLight(0xffc27a, 1.2); back.position.set(6, 4, -7); scene.add(back);

  // spin (yaw) holds the block on show and its mirror image under the glass
  try { await Promise.all([document.fonts.load(`700 80px ${SANS}`), document.fonts.load(`600 40px ${SANS}`), document.fonts.load(`500 40px ${SANS}`)]); } catch (e) { /* system faces stand in */ }
  const pieces = makeBlocks(renderer, phone, opts);
  const spin = new THREE.Group(); scene.add(spin);
  const under = new THREE.Group(); under.scale.y = -1; under.position.y = FLOOR * 2; spin.add(under);
  pieces.forEach((p, i) => { p.mirror = p.group.clone(); p.group.visible = p.mirror.visible = i === 0; spin.add(p.group); under.add(p.mirror); });
  let index = Math.min(pieces.length - 1, Math.max(0, opts.start | 0));
  const only = (i) => { pieces.forEach((p, k) => { p.group.visible = p.mirror.visible = k === i; }); scene.environment = rooms[pieces[i].room]; };
  only(index);

  // the black glass: clear near the foot of the piece, so the reflection shows, closing to the dark of the room
  const flat = (w, h, map, extra) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, ...extra }));
  const glass = flat(26, 26, radial([[0, "rgba(255,255,255,0.56)"], [0.09, "rgba(255,255,255,0.72)"], [0.2, "rgba(255,255,255,0.95)"], [0.3, "rgba(255,255,255,1)"], [1, "rgba(255,255,255,1)"]]), { color: room });
  glass.rotation.x = -Math.PI / 2; glass.position.y = FLOOR; glass.renderOrder = 2; scene.add(glass);
  const glowOf = (p) => new THREE.Color(p.glow);
  const pool = flat(11, 11, radial([[0, "rgba(255,255,255,0.34)"], [0.3, "rgba(255,255,255,0.09)"], [1, "rgba(255,255,255,0)"]]), { blending: THREE.AdditiveBlending, color: glowOf(pieces[0]) });
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, FLOOR + 0.005, 0.3); pool.scale.set(1, 0.42, 1); pool.renderOrder = 3; scene.add(pool);

  // a glow on the wall behind, in the colour of the block on show; a swap fades it from one colour to the next
  const tintOf = (p) => new THREE.Color(p.tint).multiplyScalar(0.24);
  const halo = flat(1, 1, radial([[0, "rgba(255,255,255,0.8)"], [0.3, "rgba(255,255,255,0.5)"], [0.6, "rgba(255,255,255,0.17)"], [0.85, "rgba(255,255,255,0.03)"], [1, "rgba(255,255,255,0)"]]), { blending: THREE.AdditiveBlending, color: tintOf(pieces[index]) });
  halo.position.set(0, FLOOR + 2.1, -5.5); halo.renderOrder = 2.5; halo.visible = false; scene.add(halo);   // from this height the wall glow reads as a box, so the light on the glass does the work alone
  //   // drawn after the glass, so it has no horizon; the pieces in front still hide it
  const tintA = new THREE.Color(), tintB = new THREE.Color(), glowA = new THREE.Color(), glowB = new THREE.Color();
  pool.material.color.copy(glowOf(pieces[index]));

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

  // framing: the block on show always fits its stage; a swap glides from one framing to the next
  const fit = { w: pieces[index].w, h: pieces[index].h, up: pieces[index].up };
  let rise = 0, low = BH / 2;   // how much taller than lying flat the block on show stands right now (eased), and its half height
  const cam = { pos: new THREE.Vector3(), target: new THREE.Vector3() }, view = { w: 0, h: 0 }, lift = () => (typeof opts.lift === "function" ? opts.lift() : opts.lift || 0);
  const frame = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    if (w !== view.w || Math.abs(h - view.h) > 2) { view.w = w; view.h = h; renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // a block stood on its end is taller than one lying down: the camera steps back and looks higher by as much as it has risen
    const dist = Math.max(((fit.h + rise * 1.15) * 0.5) / (t * 0.52), (fit.w * 0.5) / (t * camera.aspect * (phone ? 0.88 : 0.77)));   // on a phone the block may fill the width; beside the headline on a wide screen it keeps clear of it
    cam.target.set(0, FLOOR + fit.up + rise * 0.42 - 2 * t * dist * lift(), 0);   // lift: how far above the middle of the stage the piece sits, as a share of its height
    cam.pos.set(0, cam.target.y + dist * Math.sin(EL), dist * Math.cos(EL));
    const far = 2 * t * (dist + 5.5);            // the glow keeps inside the canvas, so its soft edge is never cut into a box
    halo.scale.set(Math.min(13, far * camera.aspect * 0.9), Math.min(11, far * 0.74), 1); halo.position.y = cam.target.y + far * 0.06;
  };
  frame();
  const ro = new ResizeObserver(frame); ro.observe(stage);

  // state
  const pose = { yaw: pieces[index].yaw };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let dragYaw = 0, dragVel = 0, dragging = false, moved = 0, lastX = 0, lastY = 0, lastTurn = 0, velX = 0, velY = 0, ease = 1;
  const GRIP = 0.0058, FLING = 2.2;   // radians per pixel of drag (a swipe across a phone is about one face), and the fastest it may be thrown
  // free: how the visitor has rolled the block in the hand. A drag turns it about the upright and tips it about the
  // line across the screen, so every face can be brought round; left alone, it comes back to rest stamp up.
  const free = new THREE.Quaternion(), freeFrom = new THREE.Quaternion(), REST = new THREE.Quaternion(), dq = new THREE.Quaternion(), UP = V(0, 1, 0), ACROSS = V(1, 0, 0), corner = V(0, 0, 0);
  const CORNERS = [-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => [V(sx * BL / 2, -BH / 2, sz * BD / 2), V(sx * TL / 2, BH / 2, sz * TD / 2)]));
  function roll(ax, ay) {
    const th = spin.rotation.y; ACROSS.set(Math.cos(th), 0, Math.sin(th));      // the screen's left-to-right line, seen from inside the turntable
    free.premultiply(dq.setFromAxisAngle(ACROSS, ay)).premultiply(dq.setFromAxisAngle(UP, ax)).normalize();
  }
  /** Lay the block on show in its rolled pose, with whichever corner is lowest resting on the glass. */
  function rest() {
    low = 0; for (const c of CORNERS) low = Math.max(low, -corner.copy(c).applyQuaternion(free).y);
    corner.set(0, BH / 2, 0).applyQuaternion(free);
    for (const m of [pieces[index].group, pieces[index].mirror]) { m.quaternion.copy(free); m.position.set(-corner.x, FLOOR + low - corner.y, -corner.z); }
  }
  let entrance = null, entered = reduce, turn = null, turnBase = 0, showing = false, disposed = false, raf = 0, onScreen = true;
  let swap = null, swapYaw = 0, sweepYaw = 0;
  const onMove = (e) => {
    const r = stage.getBoundingClientRect();
    pointer.x = clamp01((e.clientX - r.left) / r.width) * 2 - 1; pointer.y = clamp01((e.clientY - r.top) / r.height) * 2 - 1;
    if (dragging) {
      const now = performance.now(), dx = e.clientX - lastX, dy = e.clientY - lastY, ax = dx * GRIP, ay = dy * GRIP, dt = Math.min(0.05, Math.max(0.004, (now - lastTurn) / 1000));
      lastX = e.clientX; lastY = e.clientY; moved += Math.abs(dx) + Math.abs(dy); roll(ax, ay);
      velX = THREE.MathUtils.clamp(velX * 0.5 + (ax / dt) * 0.5, -FLING, FLING); velY = THREE.MathUtils.clamp(velY * 0.5 + (ay / dt) * 0.5, -FLING, FLING);   // radians a second, for the moment after the hand lets go
      lastTurn = now;
    }
  };
  const onDown = (e) => { if (!entered || swap) return; dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; velX = velY = 0; opts.onGrab?.(); };
  const onUp = () => { if (!dragging) return; dragging = false; if (performance.now() - lastTurn > 90) velX = velY = 0; if (moved < 6) tap(); };   // a finger that had stopped throws nothing
  window.addEventListener("pointermove", onMove, { passive: true });
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);

  /** One full turn, so the lights run right round the piece. */
  function tap() {
    if (!entered || turn || swap) return;
    turn = { t0: performance.now(), dur: reduce ? 1 : 1700 };
    opts.onTap?.();
  }

  /** Put the piece's foot on the glass at a given size (1 = full size), for the swap. */
  function size(s) { spin.scale.setScalar(Math.max(s, 1e-4)); spin.position.y = FLOOR * (1 - s); pool.material.opacity = clamp01(s); }

  /**
   * Swap to piece i. The block on show spins down into the glass while the room dims, the lights sweep across,
   * and the next piece spins up into its pose. `onShow(i)` fires at the moment they change over.
   */
  function show(i) {
    i = ((i % pieces.length) + pieces.length) % pieces.length;
    if (i === index || swap) return Promise.resolve(index);
    return new Promise((done) => {
      const from = pieces[index], to = pieces[i];
      if (reduce || !entered) { index = i; only(i); pose.yaw = to.yaw; fit.w = to.w; fit.h = to.h; fit.up = to.up; halo.material.color.copy(tintOf(to)); pool.material.color.copy(glowOf(to)); dragYaw = dragVel = velX = velY = 0; free.identity(); rest(); opts.onShow?.(i); done(i); return; }
      turn = null; turnBase = 0; dragging = false;
      swap = { t0: performance.now(), dur: 1350, from, to, i, changed: false, yaw0: pose.yaw + dragYaw, done };
      tintA.copy(tintOf(from)); tintB.copy(tintOf(to)); glowA.copy(glowOf(from)); glowB.copy(glowOf(to)); dragYaw = dragVel = velX = velY = 0; freeFrom.copy(free); pose.yaw = swap.yaw0;
    });
  }
  const CUT = 0.42;
  function applySwap(p) {
    const s = swap, lerp = THREE.MathUtils.lerp;
    if (p < CUT) {
      const q = p / CUT, e = easeIn(q);
      size(1 - e); swapYaw = e * 2.6; pose.yaw = s.yaw0; free.copy(freeFrom).slerp(REST, easeInOut(q));   // a block left rolled over rights itself on the way down
      renderer.toneMappingExposure = lerp(1, 0.5, q * q);
    } else {
      if (!s.changed) { s.changed = true; free.identity(); index = s.i; only(s.i); opts.onShow?.(s.i); }
      const q = (p - CUT) / (1 - CUT);
      size(easeOutBack(q)); swapYaw = (1 - easeOut(q)) * -2.4; pose.yaw = s.to.yaw;
      renderer.toneMappingExposure = lerp(0.5, 1, easeOut(q));
    }
    const g = easeInOut(p);
    halo.material.color.lerpColors(tintA, tintB, g); pool.material.color.lerpColors(glowA, glowB, g);
    fit.w = lerp(s.from.w, s.to.w, g); fit.h = lerp(s.from.h, s.to.h, g); fit.up = lerp(s.from.up, s.to.up, g);
    sweepYaw = Math.sin(p * Math.PI) * 1.15;        // the strips of light run across the gold as the pieces change over
    dustMat.opacity = 0.7 + Math.sin(p * Math.PI) * 0.3;
  }
  function endSwap() { const d = swap.done, i = swap.i; swap = null; swapYaw = sweepYaw = 0; size(1); renderer.toneMappingExposure = 1; dustMat.opacity = 0.7; lastTurn = performance.now(); d(i); }

  const lookFrom = new THREE.Vector3(), lookAt = new THREE.Vector3();
  const closeFrom = new THREE.Vector3(0.5, FLOOR + BH + 1.9, 2.5), closeAt = new THREE.Vector3(0, FLOOR + BH, 0);
  function applyEntrance(p) {
    const e = easeInOut(p), rest = pieces[index].yaw;
    lookFrom.lerpVectors(closeFrom, cam.pos, e); lookAt.lerpVectors(closeAt, cam.target, e);
    pose.yaw = THREE.MathUtils.lerp(rest + 0.7, rest, easeInOut(smooth(0.1, 1, p)));
    renderer.toneMappingExposure = THREE.MathUtils.lerp(0.02, 1, easeInOut(smooth(0, 0.7, p)));
    dustMat.opacity = 0.7 * smooth(0.35, 0.9, p);
    pool.material.opacity = smooth(0.3, 0.9, p); halo.material.opacity = smooth(0.25, 0.95, p);
  }
  function settle() { entrance = null; entered = true; showing = true; renderer.toneMappingExposure = 1; dustMat.opacity = 0.7; pool.material.opacity = 1; halo.material.opacity = 1; pose.yaw = pieces[index].yaw; }
  function playEntrance(onProgress) {
    return new Promise((done) => {
      if (reduce) { settle(); onProgress?.(1); done(); return; }
      entered = false; showing = true;
      entrance = { t0: performance.now(), dur: 3400, onProgress, done };
      applyEntrance(0);
    });
  }

  function draw(now, dt) {
    if (swap) { const p = clamp01((now - swap.t0) / swap.dur); applySwap(p); if (p >= 1) endSwap(); }
    frame();
    const r = stage.getBoundingClientRect();
    const away = entered ? clamp01(-r.top / Math.max(1, r.height)) : 0;
    if (entrance) {
      const p = clamp01((now - entrance.t0) / entrance.dur);
      applyEntrance(p); entrance.onProgress?.(p);
      if (p >= 1) { const d = entrance.done; settle(); d(); }
    } else { lookFrom.copy(cam.pos); lookAt.copy(cam.target); }
    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3); pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3);
    const held = dragging || now - lastTurn < 6000;
    if (!dragging && !swap) {
      if (Math.abs(velX) + Math.abs(velY) > 0.02) { roll(velX * dt, velY * dt); const k = Math.exp(-4.5 * dt); velX *= k; velY *= k; }   // it keeps turning a moment after the hand lets go
      if (!held) free.slerp(REST, Math.min(1, dt * 2.2));
    }
    ease += ((held ? 0 : 1) - ease) * Math.min(1, dt * 3);   // while it is in the hand, the slow sway and the lean to the pointer wait
    rest(); rise += (Math.max(0, low * 2 - BH) - rise) * Math.min(1, dt * 5);
    const t = now / 1000, live = entered ? ease : 0;
    if (turn) { const p = clamp01((now - turn.t0) / turn.dur); turnBase = easeInOut(p) * TAU; if (p >= 1) { turn = null; turnBase = 0; } }
    spin.rotation.y = pose.yaw + dragYaw + turnBase + swapYaw + live * (Math.sin(t * 0.3) * 0.3 + pointer.sx * 0.2) + away * 1.3;
    scene.environmentRotation.y = live * Math.sin(t * 0.21) * 0.22 + sweepYaw;   // the room drifts a little, so the gold is never still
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
    else if (swap && now - swap.t0 > swap.dur) { applySwap(1); endSwap(); }      // a swap asked for off screen still lands
    raf = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; }, { rootMargin: "120px" });
  io.observe(stage);
  // compile every piece's shaders before the first visible frame, so the first swap does not stutter
  pieces.forEach((p) => { p.group.visible = p.mirror.visible = true; }); composer.render(0); only(index);
  raf = requestAnimationFrame(tick);

  return {
    playEntrance, settle, tap, show,
    next() { return show(index + 1); },
    get index() { return index; },
    get busy() { return !!swap || dragging || performance.now() - lastTurn < 6500; },
    /** Roll the block on show by hand: turn (about the upright) and tip (toward the viewer), in radians. */
    roll(turnBy, tipBy) { roll(turnBy, tipBy); lastTurn = performance.now(); },
    count: pieces.length,
    /** Draw one still frame of piece i at a given turn (used for checking the lighting and for the stand-in picture). */
    still(i = index, yaw) { index = i; free.identity(); only(i); settle(); const p = pieces[i]; halo.material.color.copy(tintOf(p)); pool.material.color.copy(glowOf(p)); fit.w = p.w; fit.h = p.h; fit.up = p.up; size(1); pointer.sx = pointer.sy = pointer.x = pointer.y = 0; dragYaw = (yaw ?? p.yaw) - p.yaw; dragVel = 0; lastTurn = Infinity; showing = false; draw(0, 0); },
    snapshot(type = "image/webp", q = 0.92) { settle(); pointer.sx = pointer.sy = 0; dragYaw = 0; draw(0, 0); return canvas.toDataURL(type, q); },
    dispose() { disposed = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); window.removeEventListener("pointercancel", onUp); composer.dispose(); renderer.dispose(); }
  };
}

// hand the factory to the page script (a classic script) and say it is here
window.MT = window.MT || {};
window.MT.createBlocks = createBlocks;
window.dispatchEvent(new Event("mt-blocks-code"));
