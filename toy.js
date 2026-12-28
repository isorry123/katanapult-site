// The road at the top of the page: people come along it to flatten the village, and you put traps in their way.
// Every shape is made here. The game's bought models may not be handed out, so none of them are used.
// People who fly are real rag dolls: thirteen points held together by sticks (see "bodies").
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const INK = 0x1c1b22, RED = 0xe5261f, TEAL = 0x149a90, YELLOW = 0xffc72e, PAPER = 0xfffdf4, WOOD = 0xa86a3a, BARK = 0x8a4a35;
const G = 14, STEP = 1 / 120, MEN = 14;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rand = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.floor(Math.random() * l.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function createToy(box, on) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio || 1, 1.75);
  renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement; box.appendChild(canvas);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .2, 260);

  // ---------- the look ----------
  const steps = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 4, 1, THREE.RedFormat); steps.needsUpdate = true;
  const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps });
  const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  scene.background = picture(8, 512, (c) => { const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#1c86f2'); g.addColorStop(.42, '#58b2ff'); g.addColorStop(.62, '#c4e9ff'); c.fillStyle = g; c.fillRect(0, 0, 8, 512); });
  scene.fog = new THREE.Fog(0xb6def0, 34, 120);
  scene.add(new THREE.HemisphereLight(0xe4ecff, 0xb7a7d8, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0cf, 2.4); sun.position.set(-11, 17, 4); sun.target.position.set(1, 0, -9); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.bias = -.0007; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 19, bottom: -17, near: 1, far: 60 }); scene.add(sun, sun.target);

  function paint(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  }
  const block = (w, h, d, color, ...at) => paint(new THREE.BoxGeometry(w, h, d), color, ...at);
  const rod = (top, bottom, h, color, ...at) => paint(new THREE.CylinderGeometry(top, bottom, h, 12), color, ...at);
  const ball = (r, color, sx, sy, sz, ...at) => { const g = new THREE.SphereGeometry(r, 16, 11); g.scale(sx, sy, sz); return paint(g, color, ...at); };
  const bar = (a, b, w, color) => { const d = b.clone().sub(a), g = new THREE.BoxGeometry(w, d.length(), w); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); return paint(g, color, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
  function fatter(geo, w) { // the same shape, a little larger: seen from inside it's the ink line
    const p = geo.attributes.position, n = geo.attributes.normal, sums = new Map(), key = (i) => `${Math.round(p.getX(i) * 400)},${Math.round(p.getY(i) * 400)},${Math.round(p.getZ(i) * 400)}`;
    for (let i = 0; i < p.count; i++) { const k = key(i), s = sums.get(k) || V(); s.x += n.getX(i); s.y += n.getY(i); s.z += n.getZ(i); sums.set(k, s); }
    for (const s of sums.values()) s.normalize();
    const out = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const s = sums.get(key(i)); out[i * 3] = p.getX(i) + s.x * w; out[i * 3 + 1] = p.getY(i) + s.y * w; out[i * 3 + 2] = p.getZ(i) + s.z * w; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(out, 3)); return g;
  }
  const merged = (parts) => Array.isArray(parts) ? mergeGeometries(parts) : parts;
  function solid(parts, line = .02, material = toon) { const geo = merged(parts), m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true; if (line) m.add(new THREE.Mesh(fatter(geo, line), inkMat)); return m; }
  function many(parts, count, line = .014, material = toon, shadow = true) {
    const geo = merged(parts), m = new THREE.InstancedMesh(geo, material, count); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
    if (line) { m.ink = new THREE.InstancedMesh(fatter(geo, line), inkMat, count); m.ink.instanceMatrix = m.instanceMatrix; m.ink.frustumCulled = false; scene.add(m.ink); }
    scene.add(m); return m;
  }
  const show = (m, n) => { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (m.ink) m.ink.count = n; };

  // ---------- the ground: flat shapes over each other, drawn first and without depth, so that they never flicker ----------
  let layer = -50;
  function flat(points, color, holes) {
    const s = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ color, gradientMap: steps, depthWrite: false })); m.receiveShadow = true; m.renderOrder = layer++; m.frustumCulled = false; scene.add(m); return m;
  }
  const r = seeded(20);
  const blob = (x, z, a, b, n = 11) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, k = .82 + r() * .32; return [x + Math.cos(t) * a * k, z + Math.sin(t) * b * k]; });
  const soft = (pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => V(x, 0, z)), true).getPoints(pts.length * 5).map((p) => [p.x, p.z]);
  flat([[-160, 40], [160, 40], [160, -190], [-160, -190]], 0x8fbf52);
  for (let i = 0; i < 34; i++) flat(soft(blob((r() - .5) * 46, 6 - r() * 66, 2 + r() * 4, 1 + r() * 2.4)), i % 2 ? 0x7fb04a : 0x9ccb5c);
  const WAY = (z) => Math.sin(z * .085) * .9 * smooth((-z - 14) / 20);
  { const left = [], right = []; for (let z = 12; z >= -100; z -= 2.6) { left.push([WAY(z) - 2.7 - r() * .5, z]); right.unshift([WAY(z) + 2.7 + r() * .5, z]); } flat([...left, ...right], 0xe2c07e);
    for (let i = 0; i < 26; i++) { const z = 7 - r() * 46; flat(soft(blob(WAY(z) + (r() - .5) * 3.6, z, .5 + r() * 1.1, .25 + r() * .5, 8)), i % 2 ? 0xd3ae6c : 0xeccf95); } }
  // Whatever stands farther away than the ground must not be painted over it, so this writes only the depth.
  for (const [z1, z2, y] of [[40, -17.2, -.02], [-17.2, -20.6, -.9], [-20.6, -190, -.02]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(400, z1 - z2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false })); m.position.set(0, y, (z1 + z2) / 2); m.renderOrder = -1; scene.add(m); }
  // the stream, with a plank bridge
  const STREAM = [-20.6, -17.2], inStream = (z) => z > STREAM[0] && z < STREAM[1];
  { const a = [], b = []; for (let x = -60; x <= 60; x += 3) { a.push([x, STREAM[1] + .55 + r() * .4]); b.unshift([x, STREAM[0] - .5 - r() * .4]); } flat([...a, ...b], 0xb79a6a); flat([...a.map(([x, z]) => [x, z - .42]), ...b.map(([x, z]) => [x, z + .42])], 0x2f8f9d); }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(120, STREAM[1] - STREAM[0]).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3fa9b8, transparent: true, opacity: .72 })); water.position.set(0, .03, (STREAM[0] + STREAM[1]) / 2); scene.add(water);
  const foam = many(paint(new THREE.PlaneGeometry(1, .06).rotateX(-Math.PI / 2), 0xffffff), 34, 0, new THREE.MeshBasicMaterial({ color: 0xffffff }), false); foam.receiveShadow = false;
  const foams = Array.from({ length: 34 }, () => ({ x: (r() - .5) * 60, z: STREAM[0] + .3 + r() * 2.9, w: .4 + r() * 1.3, v: .8 + r() * .5 }));

  // ---------- things that stand about ----------
  const set = [], walls = []; // walls: what people fly into
  const cyl = (x, z, rad, h, what) => walls.push({ x, z, rad, h, what }), crate = (x, z, hw, hd, h, what) => walls.push({ x, z, hw, hd, h, what });
  for (let i = 0; i < 9; i++) set.push(block(3.5, .12, .46, i % 2 ? 0xc48a52 : 0xb57a45, 0, .16, STREAM[0] - .2 + i * .48));
  for (const x of [-1.8, 1.8]) set.push(block(.16, .16, 4.6, WOOD, x, .1, -18.9), ...[-20.9, -18.9, -16.9].map((z) => rod(.09, .09, .9, WOOD, x, .45, z)), block(.09, .09, 4.4, WOOD, x, .82, -18.9));
  // poles with wires, as in the village
  const poles = [[-11.8, -12], [-9, -29], [-7.6, -47]];
  poles.forEach(([x, z]) => { set.push(rod(.11, .15, 8.4, 0x9a8f86, x, 4.2, z), block(1.9, .13, .13, 0x6d655f, x, 7.6, z), block(1.4, .11, .11, 0x6d655f, x, 6.9, z), rod(.22, .22, .6, 0xb9b4b8, x + .32, 6.2, z), rod(.156, .16, .5, YELLOW, x, 1.25, z), rod(.158, .16, .16, INK, x, 1.25, z)); cyl(x, z, .2, 8.4, 'pole'); });
  { const wires = []; for (let i = -1; i < 2; i++) { const a = i < 0 ? [-12, 12] : poles[i], b = poles[i + 1]; for (const [dx, y] of [[-.85, 7.7], [.85, 7.7], [-.6, 7], [.6, 7]]) { let q = null; for (let k = 0; k <= 9; k++) { const t = k / 9, p = V(a[0] + (b[0] - a[0]) * t + dx, y - Math.sin(Math.PI * t) * .9, a[1] + (b[1] - a[1]) * t); if (q) wires.push(bar(q, p, .03, INK)); q = p; } } } const m = solid(wires, 0); m.castShadow = false; scene.add(m); }
  // a surveyor's peg every ten metres
  const plate = (t) => new THREE.Mesh(new THREE.BoxGeometry(.74, .44, .06), new THREE.MeshToonMaterial({ gradientMap: steps, map: picture(192, 112, (c) => { c.fillStyle = '#fffdf4'; c.fillRect(0, 0, 192, 112); c.fillStyle = '#1c1b22'; c.font = '84px "Dela Gothic One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 96, 62); }) }));
  const pegs = []; for (let i = 1; i <= 6; i++) { const z = 1.5 - i * 10, x = WAY(z) + 3.5; pegs.push([x, z]); set.push(block(.09, 1.25, .09, 0xf1e2c0, x, .6, z), block(.12, .1, .12, RED, x, 1.27, z), block(.3, .07, .02, RED, x + .16, 1.2, z + .05, 0, 0, -.5)); const p = plate(String(i * 10)); p.position.set(x, .9, z + .08); p.castShadow = true; scene.add(p); set.push(block(.8, .5, .03, INK, x, .9, z + .03)); }
  // the notice
  { set.push(block(.1, 1.7, .1, WOOD, -4.3, .85, -5.4), block(.1, 1.7, .1, WOOD, -3.1, .85, -5.4), block(1.6, .1, .3, 0x3f8f5a, -3.7, 1.98, -5.4), block(1.42, 1.05, .06, INK, -3.7, 1.36, -5.38));
    const n = new THREE.Mesh(new THREE.BoxGeometry(1.32, .95, .06), new THREE.MeshToonMaterial({ gradientMap: steps, map: picture(396, 285, (c) => { c.fillStyle = '#fffdf4'; c.fillRect(0, 0, 396, 285); c.fillStyle = '#1c1b22'; c.font = '27px "Dela Gothic One", sans-serif'; c.textAlign = 'center'; c.fillText('Notice of construction', 198, 48); c.lineWidth = 5; c.strokeStyle = '#1c1b22'; c.beginPath(); c.moveTo(70, 235); c.lineTo(70, 150); for (let i = 0; i < 4; i++) { c.lineTo(70 + i * 50 + 50, 118); c.lineTo(70 + i * 50 + 50, 150); } c.lineTo(290, 90); c.lineTo(310, 90); c.lineTo(316, 235); c.closePath(); c.stroke(); for (let i = 0; i < 5; i++) c.strokeRect(92 + i * 40, 178, 20, 22); }) })); n.position.set(-3.7, 1.36, -5.34); scene.add(n); crate(-3.7, -5.4, .75, .12, 2, 'wood'); }
  scene.add(solid(set, .025));

  // cedars: the near ones have an ink line, the far ones are only colour
  function cedar(tone, far) {
    const parts = [rod(.13, .34, 3.4, BARK, 0, 1.7, 0)], q = seeded(5);
    for (let i = 0; i < 6; i++) { const g = new THREE.ConeGeometry(1.9 - i * .28, 1.9, far ? 7 : 9, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const t = Math.round(Math.atan2(p.getX(k), p.getZ(k)) * 10), w = .78 + Math.abs(Math.sin(t * 2.3)) * .34; p.setXYZ(k, p.getX(k) * w, p.getY(k) - Math.abs(Math.cos(t * 3.1)) * .35, p.getZ(k) * w); } const n = g.toNonIndexed(); n.computeVertexNormals(); parts.push(paint(n, tone[i % tone.length], q() * .1, 2.9 + i * 1.12, 0, 0, i * .7, 0)); }
    return mergeGeometries(parts.map((g) => { g.computeVertexNormals(); return g; }));
  }
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = V(0, 1, 0);
  const plant = (mesh, list) => { list.forEach(([x, z, s, t], i) => mesh.setMatrixAt(i, m4.compose(V(x, 0, z), q4.setFromAxisAngle(up, t), V(s, s * (1 + (t % 1) * .25), s)))); show(mesh, list.length); };
  { const near = [[-15.5, -13, .85, 1], [-12.6, -15.5, .7, 2.2], [-18, -16, .95, 4], [11.6, -9, .8, 5], [13.8, -12, .95, 1.4], [11, -15.4, .7, 3.2], [15.5, -7, .95, 2.6]]; near.forEach(([x, z, s]) => cyl(x, z, .36 * s, 9, 'tree')); plant(many(cedar([0x3f8a4c, 0x4b9b52, 0x377d49]), near.length, .035), near);
    const far = []; for (let i = 0; i < 170; i++) { const side = i % 2 ? 1 : -1, z = -22 - r() * 74; far.push([side * (11 + r() * r() * 46 - Math.max(0, -z - 50) * .06), z, .62 + r() * .5, r() * 6]); } for (let i = 0; i < 40; i++) far.push([(i - 20) * 3.1 + r() * 2, -100 - r() * 9, 1 + r() * .5, r() * 6]); for (let i = 0; i < 26; i++) far.push([(i % 2 ? 1 : -1) * (21 + r() * 16), -6 - r() * 18, .8 + r() * .4, r() * 6]);
    plant(many(cedar([0x4a9560, 0x5aa56a, 0x428a5b], true), far.length, 0, toon, false), far); }
  { const hills = []; for (const [x, z, w, h, c] of [[-46, -128, 40, 26, 0x86bfae], [8, -140, 48, 34, 0x93c8bd], [58, -130, 38, 24, 0x86bfae], [-92, -120, 44, 30, 0x93c8bd], [104, -120, 44, 32, 0x93c8bd]]) hills.push(ball(1, c, w, h, 14, x, -3, z)); scene.add(new THREE.Mesh(mergeGeometries(hills), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
    const puffs = []; for (const [x, y, s] of [[-58, 40, 1.5], [-14, 56, 1], [38, 44, 1.6], [80, 58, 1.2], [8, 34, .7]]) for (const [dx, dy, k] of [[0, 0, 5], [-6, -1.6, 3.4], [6, -1.4, 3.8], [2, 2.6, 3.4], [-10.5, -2.6, 2], [10.6, -2.6, 2.2]]) puffs.push(ball(k * s, 0xffffff, 1.1, .8, .3, x + dx * s, y + dy * s, -170)); scene.add(new THREE.Mesh(mergeGeometries(puffs), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }))); }
  { const blade = (a, h) => paint(new THREE.ConeGeometry(.035, h, 3), 0xffffff, Math.sin(a) * .07, h / 2, Math.cos(a) * .07, Math.cos(a) * .3, 0, -Math.sin(a) * .3), n = small ? 260 : 560, m = many([blade(0, .3), blade(2, .38), blade(4, .26)], n, 0, toon, false), c = new THREE.Color(); let k = 0; while (k < n) { const x = (r() - .5) * 26, z = 6 - r() * 34; if (Math.abs(x - WAY(z)) < 3.1 || z < STREAM[1] + 1 && z > STREAM[0] - 1) continue; m.setMatrixAt(k, m4.compose(V(x, 0, z), q4.setFromAxisAngle(up, r() * 6), V(1, .8 + r() * .8, 1))); m.setColorAt(k++, c.set(pick([0x6fa544, 0xa9d667, 0x7db54b]))); } show(m, n);
    const f = many([rod(.012, .012, .3, 0x5c9a40, 0, .15, 0), ball(.075, 0xffffff, 1, .5, 1, 0, .31, 0)], 60, 0, toon, false); for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1; f.setMatrixAt(i, m4.makeTranslation(s * (3.5 + r() * 7), 0, 4 - r() * 19)); f.setColorAt(i, c.set(pick([0xffffff, 0xffd34d, 0xf58a9b]))); } show(f, 60); }

  // vending machine
  const vend = new THREE.Group(); vend.position.set(-4.5, 0, -10.4); vend.rotation.y = .45; scene.add(vend);
  vend.add(solid([block(1.25, 2.1, .85, RED, 0, 1.05, 0), block(1.03, 1, .06, 0xe5f6ff, 0, 1.45, .42), block(1.27, .16, .87, PAPER, 0, 2.03, 0), block(.6, .22, .06, INK, -.1, .32, .42), ...[0, 1].flatMap((y) => [0, 1, 2, 3, 4].map((i) => rod(.07, .07, .25, [TEAL, YELLOW, 0x4a90d9, 0xf58a9b, PAPER][(i + y * 2) % 5], -.4 + i * .2, 1.22 + y * .45, .47)))], .03)); crate(-4.5, -10.4, .75, .6, 2.1, 'vend'); let vendT = 9;
  // the bulldozer they came with, and the cat that has found it warm
  const dozer = new THREE.Group(); dozer.position.set(4.6, 0, -25.5); dozer.rotation.y = -.75; dozer.scale.setScalar(1.35); scene.add(dozer);
  { const Y = 0xf6b91f, parts = [block(1.2, .5, 2.5, Y, 0, .95, 0), block(.98, .72, 1.25, Y, 0, 1.45, .55), block(.8, .1, .7, INK, 0, 1.24, -.6), block(.7, .16, .6, 0x9a3a2e, 0, 1.36, -.62), block(.7, .75, .14, 0x9a3a2e, 0, 1.72, -.95), rod(.07, .07, .85, INK, .3, 2.15, .75), block(2.9, 1.05, .14, Y, 0, .62, 2.05, -.14), block(2.96, .12, .2, 0x8d8b96, 0, .12, 2.14), ...[-1, 1].map((s) => block(.13, .16, 2.2, Y, s * 1.12, .62, 1)), ...[0, 1, 2, 3].map((i) => block(.06, .4, .03, INK, -.3 + i * .2, 1.45, 1.19))]; for (const s of [-1, 1]) { parts.push(block(.44, .66, 2.3, 0x34323d, s * .84, .42, -.05)); for (const z of [-1.1, 1]) parts.push(rod(.36, .36, .46, 0x34323d, s * .84, .42, z, 0, 0, Math.PI / 2), rod(.2, .2, .5, Y, s * .84, .42, z, 0, 0, Math.PI / 2)); for (let i = 0; i < 9; i++) parts.push(block(.5, .07, .1, 0x5b5866, s * .84, .77, -1.1 + i * .26)); } dozer.add(solid(parts, .025)); } crate(4.6, -25.5, 1.9, 1.9, 2.3, 'dozer'); let dozerT = 9;
  function makeCat(asleep) {
    const g = new THREE.Group(), F = 0xfffaf0, O = 0xf39a3a, head = new THREE.Group(), ear = (s, c) => paint(new THREE.ConeGeometry(.075, .15, 4), c, s * .11, .17, 0, 0, .78, -s * .25);
    head.add(solid([ball(.19, F, 1.12, .92, .95), ball(.1, O, 1, .7, .7, .1, .12, .07), ear(-1, INK), ear(1, O), ball(.028, INK, 1, asleep ? .3 : 1.4, .6, -.075, .02, .175), ball(.028, INK, 1, asleep ? .3 : 1.4, .6, .075, .02, .175), ball(.02, 0xf08a9a, 1.3, .8, .7, 0, -.035, .185)], .012));
    const tail = new THREE.Group(); tail.add(solid([rod(.035, .045, .34, O, 0, .15, 0), ball(.045, INK, 1, 1.2, 1, 0, .34, 0)], .011));
    if (asleep) { g.add(solid([ball(.27, F, 1.35, .62, .95, 0, .15, 0), ball(.16, O, 1.1, .6, 1, -.12, .24, -.05)], .013)); head.position.set(.27, .2, .14); tail.position.set(-.3, .1, .1); tail.rotation.set(1.2, 0, -.7); }
    else { g.add(solid([ball(.2, F, .9, 1.25, 1, 0, .24, 0), ball(.13, O, .8, 1, .8, .04, .3, -.12), ball(.06, F, 1, .7, 1.3, -.08, .05, .14), ball(.06, F, 1, .7, 1.3, .08, .05, .14), paint(new THREE.TorusGeometry(.12, .025, 6, 16), RED, 0, .44, .03, 1.5)], .013)); head.position.set(0, .6, .05); tail.position.set(0, .08, -.18); tail.rotation.x = -.5; }
    g.add(head, tail); g.head = head; g.tail = tail; return g;
  }
  const sleeper = makeCat(true); sleeper.position.set(0, 1.82, .5); sleeper.rotation.y = .4; dozer.add(sleeper);
  // the marked tree
  const tree = new THREE.Group(); tree.position.set(-5.9, 0, -14.6); scene.add(tree); { const g = cedar([0x4f9e50, 0x5cac55, 0x458f4c]); const m = solid([g, rod(.3, .32, .16, RED, 0, 1.35, 0), rod(.315, .33, .16, PAPER, 0, 1.18, 0), rod(.32, .34, .16, RED, 0, 1.01, 0)], .035); tree.add(m); } let treeT = -1, treeHit = false; const treeWall = { x: -5.9, z: -14.6, rad: .42, h: 8, what: 'marked' }; walls.push(treeWall);
  // a nest on a rock, and who lives in it
  const NEST = V(6.8, 3.6, -13.6);
  { const parts = [], q = seeded(9); for (let i = 0; i < 5; i++) parts.push(paint(new THREE.CylinderGeometry(1.02 - (i % 2) * .13, 1.12 - (i % 2) * .1, .72, 9), i % 2 ? 0xc9744a : 0xdc9058, NEST.x, .36 + i * .7, NEST.z, 0, i)); const rock = solid(parts, .03); scene.add(rock); const twigs = [paint(new THREE.CylinderGeometry(1.3, 1, .34, 14), 0x7a5230, NEST.x, NEST.y - .1, NEST.z)]; for (let i = 0; i < 46; i++) { const a = q() * 6.3, rr = 1.2 + q() * .2; twigs.push(rod(.035, .035, 1, i % 2 ? 0x9a6a3c : 0x6b4526, NEST.x + Math.cos(a) * rr, NEST.y + .02 + q() * .3, NEST.z + Math.sin(a) * rr, Math.PI / 2, 0, a + q() * .7)); } for (const [x, z, c] of [[-.4, .1, 0xf3ead2], [.35, .35, 0xcfe3e6], [.2, -.45, 0xf3ead2]]) twigs.push(ball(.32, c, 1, 1.3, 1, NEST.x + x, NEST.y + .3, NEST.z + z)); scene.add(solid(twigs, .018)); cyl(NEST.x, NEST.z, 1.05, NEST.y - .15, 'rock'); }
  const bird = new THREE.Group(), wings = [1, -1].map((s) => { const w = new THREE.Group(), g = new THREE.BoxGeometry(2.3, .07, 1.1, 5, 1, 1); g.translate(1.15, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = p.getX(i) / 2.3; p.setZ(i, p.getZ(i) * (1 - k * .5) - k * .35); } g.computeVertexNormals(); const tips = [0, 1, 2, 3].map((i) => block(.75, .05, .2, 0x3d2a22, 2.35, 0, -.62 + i * .24, 0, -.12 * i + .25)); w.add(solid([paint(g, 0x8a5a34), ...tips], .02)); w.scale.x = s; w.position.set(s * .25, .1, 0); bird.add(w); return w; });
  bird.add(solid([ball(.46, 0x8a5a34, .9, .85, 1.75), ball(.34, 0xf4e6c8, .9, .8, 1.3, 0, -.13, .25), ball(.31, 0xf4e6c8, 1, 1, 1.1, 0, .22, .85), paint(new THREE.ConeGeometry(.13, .38, 6), 0xf39a3a, 0, .17, 1.27, Math.PI / 2 + .25), ball(.05, INK, 1, 1.3, 1, -.2, .3, 1.02), ball(.05, INK, 1, 1.3, 1, .2, .3, 1.02), block(.7, .06, .8, 0x3d2a22, 0, 0, -1.05), ...[-1, 1].flatMap((s) => [rod(.05, .05, .4, 0xf39a3a, s * .2, -.5, 0), block(.16, .05, .3, 0xf39a3a, s * .2, -.72, .06)])], .02)); bird.scale.setScalar(1.35); bird.visible = false; scene.add(bird); let birdT = -1, guest = null; const birdWay = new THREE.CatmullRomCurve3([V(30, 20, -60), V(16, 11, -26), NEST.clone().add(V(0, 1.7, 0)), V(-4, 8, -20), V(-14, 14, -48), V(-6, 26, -105)]);

  // ---------- bodies ----------
  // Points: head, shoulders, hips, elbows, hands, knees, feet. The first of each pair is at -x while he faces +z.
  const HEAD = 0, SL = 1, SR = 2, HL = 3, HR = 4, EL = 5, WL = 6, ER = 7, WR = 8, KL = 9, FL = 10, KR = 11, FR = 12, POINTS = 13;
  const REST = [[0, 1.66, 0], [-.2, 1.4, 0], [.2, 1.4, 0], [-.12, .88, 0], [.12, .88, 0], [-.3, 1.12, 0], [-.32, .84, .04], [.3, 1.12, 0], [.32, .84, .04], [-.13, .47, 0], [-.14, .06, 0], [.13, .47, 0], [.14, .06, 0]];
  const far2 = (a, b) => Math.hypot(REST[a][0] - REST[b][0], REST[a][1] - REST[b][1], REST[a][2] - REST[b][2]);
  const STICKS = [[SL, SR], [HL, HR], [SL, HL], [SR, HR], [SL, HR], [SR, HL], [HEAD, SL], [HEAD, SR], [HEAD, HL], [HEAD, HR], [SL, EL], [EL, WL], [SR, ER], [ER, WR], [HL, KL], [KL, FL], [HR, KR], [KR, FR]].map(([a, b]) => [a, b, far2(a, b)]);
  const APART = [[HL, FL, .42], [HR, FR, .42], [SL, WL, .22], [SR, WR, .22], [KL, KR, .14], [WL, HEAD, .24], [WR, HEAD, .24], [FL, HEAD, .55], [FR, HEAD, .55]];
  const CORE = [HEAD, SL, SR, HL, HR], SIZE = [.17, .11, .11, .12, .12, .06, .06, .06, .06, .07, .06, .07, .06];
  const flower = (base, spot, eye) => picture(256, 256, (c) => { c.fillStyle = base; c.fillRect(0, 0, 256, 256); const q = seeded(13); for (let i = 0; i < 42; i++) { const x = q() * 256, y = q() * 256, s = 11 + q() * 8; c.fillStyle = spot; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.257) * s, y + Math.sin(k * 1.257) * s, s * .62, 0, 7); c.fill(); } c.fillStyle = eye; c.beginPath(); c.arc(x, y, s * .45, 0, 7); c.fill(); } });
  const leopard = picture(256, 256, (c) => { c.fillStyle = '#e9a94a'; c.fillRect(0, 0, 256, 256); const q = seeded(31); for (let i = 0; i < 70; i++) { const x = q() * 256, y = q() * 256, s = 6 + q() * 7; c.strokeStyle = '#3a2520'; c.lineWidth = 6; c.fillStyle = '#b8702c'; c.beginPath(); c.ellipse(x, y, s * 1.3, s, q() * 3, 0, 5); c.fill(); c.stroke(); } });
  const coat = picture(256, 256, (c) => { c.fillStyle = '#2b5fb0'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fffdf4'; c.fillRect(176, 0, 11, 256); c.fillRect(197, 0, 11, 256); c.fillRect(0, 205, 256, 14); c.strokeStyle = '#fffdf4'; c.lineWidth = 12; c.beginPath(); c.arc(64, 80, 32, 0, 7); c.stroke(); c.fillStyle = '#e5261f'; c.beginPath(); c.arc(64, 80, 14, 0, 7); c.fill(); });
  const chest = () => { const g = new THREE.CylinderGeometry(.255, .2, .62, 16); g.scale(1, 1, .68); g.translate(0, .29, 0); return g; };
  const shirts = [[flower('#d92b26', '#fff4e4', '#ffc72e'), 0xd92b26, 0xf3efe8], [leopard, 0xe9a94a, 0x36402f], [flower('#7a45ad', '#ffc1d8', '#fff4e4'), 0x7a45ad, 0xf3efe8], [coat, 0x2b5fb0, 0x26242e]].map(([map, sleeve, legs]) => ({ mesh: many(chest(), MEN, .016, new THREE.MeshToonMaterial({ map, gradientMap: steps })), sleeve: new THREE.Color(sleeve), legs: new THREE.Color(legs), n: 0 }));
  const skins = [0xf2c199, 0xdba072, 0xb87a4c].map((c) => new THREE.Color(c)), hairs = 0x26232c;
  const parts = {
    pelvis: many([ball(.2, 0xffffff, 1, .66, .8, 0, .02, 0), block(.36, .06, .27, INK, 0, .1, 0)], MEN),
    head: many([rod(.065, .075, .16, 0xffffff, 0, -.16, 0), ball(.168, 0xffffff, .95, 1.12, .98), ball(.042, 0xffffff, .9, .8, 1.1, 0, -.02, .175), ball(.036, 0xffffff, .6, 1, .9, -.165, -.01, 0), ball(.036, 0xffffff, .6, 1, .9, .165, -.01, 0), ball(.18, hairs, 1, .74, 1.02, 0, .085, -.03), ball(.1, hairs, 1.35, .72, 1.2, 0, .175, .06), block(.3, .078, .05, INK, 0, .035, .15), block(.1, .022, .03, 0x5a2a22, 0, -.095, .155)], MEN),
    helmet: many([ball(.2, YELLOW, 1, .8, 1.06, 0, .1, 0), rod(.215, .22, .03, YELLOW, 0, .055, .015), block(.05, .05, .36, 0xe0a010, 0, .245, 0)], MEN),
    band: many([rod(.176, .176, .055, PAPER, 0, .09, 0), block(.12, .05, .04, PAPER, .05, .09, -.19, 0, 0, .5)], MEN, .01),
    uarm: many([ball(.105, 0xffffff, 1, 1, 1, 0, -.01, 0), rod(.095, .105, .2, 0xffffff, 0, -.13, 0)], MEN * 2), larm: many([rod(.058, .058, .12, 0xffffff, 0, .02, 0), rod(.056, .045, .26, 0xffffff, 0, -.14, 0), ball(.066, 0xffffff, .85, 1.1, .8, 0, -.3, 0)], MEN * 2),
    uleg: many([rod(.115, .09, .44, 0xffffff, 0, -.2, 0)], MEN * 2), lleg: many([ball(.088, 0xffffff, 1, 1, 1), rod(.088, .075, .36, 0xffffff, 0, -.19, 0)], MEN * 2), shoe: many([block(.125, .095, .29, 0x2a2733, 0, -.4, .055), block(.13, .03, .3, PAPER, 0, -.445, .055)], MEN * 2),
    rake: many([rod(.022, .022, 1.5, 0xc79a4e, 0, .1, 0), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => block(.022, .46, .015, 0xd9b25e, i * .055, .98, 0, 0, 0, -i * .13)), block(.36, .025, .03, RED, 0, .98, 0)], MEN, .009),
  };
  const men = Array.from({ length: MEN }, (_, i) => ({ i, p: new Float32Array(39), o: new Float32Array(39), state: 'gone', t: 0, shirt: i % 4, skin: i % 3, hat: i % 4 === 3 ? 1 : i % 4 === 1 ? 2 : 0, rakeP: V(), rakeV: V(), rakeQ: new THREE.Quaternion(), rakeS: V(), helP: V(), helV: V(), helS: V(), helQ: new THREE.Quaternion(), hits: 0, from: V(), seen: 0 }));
  const mid = (m, v = V()) => { const p = m.p; return v.set((p[3] + p[6] + p[9] + p[12]) / 4, (p[4] + p[7] + p[10] + p[13]) / 4, (p[5] + p[8] + p[11] + p[14]) / 4); };
  const pace = (m, v = V()) => { v.set(0, 0, 0); for (let k = SL; k <= HR; k++) { v.x += m.p[k * 3] - m.o[k * 3]; v.y += m.p[k * 3 + 1] - m.o[k * 3 + 1]; v.z += m.p[k * 3 + 2] - m.o[k * 3 + 2]; } return v.divideScalar(4 * STEP); };

  function pose(m) { // walking, written straight into the points
    const s = Math.sin(m.beat), c = Math.cos(m.beat), run = m.speed > 2.7 ? 1.25 : 1, bob = Math.abs(s) * .045 * run, lean = .09 * run, cy = Math.cos(m.turn), sy = Math.sin(m.turn), P = (k, x, y, z) => { m.p[k * 3] = m.x + x * cy + z * sy; m.p[k * 3 + 1] = y; m.p[k * 3 + 2] = m.z - x * sy + z * cy; };
    P(HEAD, 0, 1.66 + bob, lean * 1.6); P(SL, -.2, 1.4 + bob, lean + s * .05); P(SR, .2, 1.4 + bob, lean - s * .05); P(HL, -.12, .88 + bob, 0); P(HR, .12, .88 + bob, 0);
    const arm = (k, side, a) => { P(k, side * .29, 1.14 + bob, lean + Math.sin(a) * .16); P(k + 1, side * .3, .92 + bob + Math.max(0, Math.sin(a)) * .16, lean + .08 + Math.sin(a) * .38); };
    arm(EL, -1, m.beat * 1); P(ER, .33, 1.18 + bob, lean + .1); P(WR, .32, 1.2 + bob, .37 + s * .03);
    const leg = (k, side, a) => { const f = Math.sin(a) * .34 * run, h = Math.max(0, Math.cos(a)) * .2 * run; P(k, side * .13, .48 + h * .5, f * .62 + .07); P(k + 1, side * .14, .06 + h, f - h * .5); };
    leg(KL, -1, -m.beat); leg(KR, 1, -m.beat + Math.PI);
  }
  function enter(z) {
    const m = men.find((q) => q.state === 'gone'); if (!m) return;
    Object.assign(m, { state: 'walk', t: 0, z, lane: rand(-1.7, 1.7), speed: rand(2.1, 3.3), beat: rand(0, 6), turn: 0, hits: 0, hatOff: false, rakeOff: false, quiet: 0, hold: 0, met: 0, cool: 0, wet: false });
    m.x = WAY(z) + m.lane * .5; pose(m); m.o.set(m.p);
  }
  const tmp = V(), tv = V(), arm3 = V();
  function launch(m, v, spin, by) {
    const first = m.state === 'walk', c = mid(m, tmp).clone(); if (first) { m.from.copy(c); m.hits = 0; m.hatOff = m.rakeOff = true; loose(m, v); }
    m.hits++; m.state = 'fly'; m.t = 0; m.quiet = 0; m.cool = .22; m.by = by;
    for (let k = 0; k < POINTS; k++) { arm3.set(m.p[k * 3] - c.x, m.p[k * 3 + 1] - c.y, m.p[k * 3 + 2] - c.z); tv.copy(spin).cross(arm3).add(v); const wild = k > HR ? 2.2 : .3; m.o[k * 3] = m.p[k * 3] - (tv.x + rand(-wild, wild)) * STEP; m.o[k * 3 + 1] = m.p[k * 3 + 1] - (tv.y + rand(-wild, wild)) * STEP; m.o[k * 3 + 2] = m.p[k * 3 + 2] - (tv.z + rand(-wild, wild)) * STEP; }
    if (first && Math.random() < .55) setTimeout(() => on.sound('yelp', .5), 90);
    if (!star || star.state !== 'fly' && star.state !== 'carried' || star.state === 'fly' && mid(star).distanceTo(star.from) < 3) star = m;
  }
  function loose(m, v) { m.rakeV.copy(v).multiplyScalar(.5).add(V(rand(-3, 3), rand(3, 6), rand(-2, 2))); m.rakeS.set(rand(-9, 9), rand(-5, 5), rand(-9, 9)); m.helV.copy(v).multiplyScalar(.6).add(V(rand(-2, 2), rand(3, 5), 1)); m.helS.set(rand(-12, 12), 0, rand(-12, 12)); m.looseT = 0; }
  const spinOf = (v, k = 1) => V(-v.z, 0, v.x).normalize().multiplyScalar(-rand(4, 8) * k).add(V(rand(-2, 2), rand(-4, 4), rand(-2, 2)));

  function hitWall(m, w, k, speed) {
    if (m.met > 0) return; m.met = .5; const at = V(m.p[k * 3], m.p[k * 3 + 1], m.p[k * 3 + 2]); shake = Math.max(shake, still ? 0 : Math.min(.2, speed * .012));
    if (w.what === 'vend') { vendT = 0; on.sound('metal', .9); burst('can', at, 9, 2.4, 6, V(.8, 0, 1.6)); burst('star', at, 4, 3, 4); } else if (w.what === 'dozer') { dozerT = 0; on.sound('metal', 1); burst('dust', dozer.localToWorld(V(.3, 2.7, .75)), 6, .7, 3); setTimeout(() => on.sound('meow', .6), 260); } else if (w.what === 'marked') { on.sound('wood', 1); fell(); } else on.sound('wood', Math.min(1, speed / 11));
    burst('dust', at, 3, 1.6, 2);
  }
  function fell() { if (treeT >= 0) return; treeT = 0; treeHit = false; treeWall.h = 0; setTimeout(() => on.sound('creak', .8), 60); }

  function tick(m) { // one fixed step of a rag doll
    const p = m.p, o = m.o, carried = m.state === 'carried';
    for (let k = 0; k < POINTS * 3; k += 3) { const x = p[k], y = p[k + 1], z = p[k + 2], wet = inStream(z) && y < .12 && Math.abs(x) > 1.7, d = wet ? .965 : .9994; p[k] = x + (x - o[k]) * d; p[k + 1] = y + (y - o[k + 1]) * d - (wet ? -5 : G) * STEP * STEP; p[k + 2] = z + (z - o[k + 2]) * d; o[k] = x; o[k + 1] = y; o[k + 2] = z; }
    for (let i = 0; i < 6; i++) {
      for (const [a, b, len] of STICKS) { const i3 = a * 3, j3 = b * 3, dx = p[j3] - p[i3], dy = p[j3 + 1] - p[i3 + 1], dz = p[j3 + 2] - p[i3 + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, f = (d - len) / d * .5; p[i3] += dx * f; p[i3 + 1] += dy * f; p[i3 + 2] += dz * f; p[j3] -= dx * f; p[j3 + 1] -= dy * f; p[j3 + 2] -= dz * f; }
      for (const [a, b, len] of APART) { const i3 = a * 3, j3 = b * 3, dx = p[j3] - p[i3], dy = p[j3 + 1] - p[i3 + 1], dz = p[j3 + 2] - p[i3 + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; if (d < len) { const f = (d - len) / d * .5; p[i3] += dx * f; p[i3 + 1] += dy * f; p[i3 + 2] += dz * f; p[j3] -= dx * f; p[j3 + 1] -= dy * f; p[j3 + 2] -= dz * f; } }
      if (carried) { p[3] = bird.position.x - .2; p[4] = p[7] = bird.position.y - 1.05; p[5] = p[8] = bird.position.z; p[6] = bird.position.x + .2; }
    }
    if (carried) return;
    for (let k = 0; k < POINTS; k++) {
      const i = k * 3, rad = SIZE[k], bridge = Math.abs(p[i]) < 1.7, floor = inStream(p[i + 2]) ? (bridge ? .22 : -.55) : 0;
      const nx = p[i] - NEST.x, nz = p[i + 2] - NEST.z, inNest = nx * nx + nz * nz < 1.5 && p[i + 1] < NEST.y + .5 && p[i + 1] > NEST.y - .6, low = (inNest ? NEST.y + .12 : floor) + rad;
      if (p[i + 1] < low) {
        const vy = p[i + 1] - o[i + 1]; p[i + 1] = low; o[i + 1] = low + (vy < -.02 ? vy * (inNest ? .1 : .42) : 0); const grip = inNest ? .4 : .045; o[i] += (p[i] - o[i]) * grip; o[i + 2] += (p[i + 2] - o[i + 2]) * grip;
        if (k <= HR && vy < -.03 && m.met <= 0) { m.met = .16; on.sound('body', Math.min(1, -vy / STEP / 14)); burst('dust', V(p[i], low, p[i + 2]), 4, 1.8, 1.4); if (vy < -.07) shake = Math.max(shake, still ? 0 : .07); }
        if (inNest && k <= HR && birdT < 0 && !guest) callBird(m);
      }
      if (floor < 0 && !m.wet && p[i + 1] < .05) { m.wet = true; on.sound('splash', .9); burst('drop', V(p[i], .1, p[i + 2]), 14, 2.2, 6); }
      if (k > HR) continue;
      for (const w of walls) {
        if (p[i + 1] > w.h) continue; const dx = p[i] - w.x, dz = p[i + 2] - w.z; let px = 0, pz = 0, py = 0;
        if (w.rad) { const q = w.rad + rad, d = dx * dx + dz * dz; if (d >= q * q) continue; if (w.h - p[i + 1] < .25) py = w.h - p[i + 1]; else { const l = Math.sqrt(d) || 1e-3; px = dx / l * (q - l); pz = dz / l * (q - l); } }
        else { const qx = w.hw + rad - Math.abs(dx), qz = w.hd + rad - Math.abs(dz); if (qx <= 0 || qz <= 0) continue; if (w.h - p[i + 1] < .3) py = w.h - p[i + 1]; else if (qx < qz) px = Math.sign(dx) * qx; else pz = Math.sign(dz) * qz; }
        const vx = p[i] - o[i], vy = p[i + 1] - o[i + 1], vz = p[i + 2] - o[i + 2], fast = Math.hypot(vx, vy, vz) / STEP; p[i] += px; p[i + 1] += py; p[i + 2] += pz;
        o[i] = p[i] - vx * (px ? -.5 : .8); o[i + 1] = p[i + 1] - vy * (py ? -.55 : .9); o[i + 2] = p[i + 2] - vz * (pz ? -.5 : .8); if (fast > 4) hitWall(m, w, k, fast);
      }
    }
  }
  function callBird(m) { guest = m; m.held = true; birdT = 0; bird.visible = true; on.sound('flap', .8); }

  // ---------- traps ----------
  const chevron = (y) => [-1, 1].map((s) => block(.42, .02, .13, YELLOW, s * .15, .035, y, 0, s * .62, 0));
  const make = {
    spring() { const g = new THREE.Group(), top = new THREE.Group(), coil = []; class Helix extends THREE.Curve { getPoint(t) { const a = t * Math.PI * 9; return V(Math.cos(a) * .27, t * .3, Math.sin(a) * .27); } } coil.push(paint(new THREE.TubeGeometry(new Helix(), 80, .035, 6), 0xc9ccd6)); g.add(solid([block(1.15, .07, .9, 0x7d8494, 0, .035, 0)], .018)); const c = solid(coil, .012); c.position.y = .06; g.add(c); top.add(solid([block(1.32, .06, 1.06, RED), ...chevron(-.2), ...chevron(.12), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => rod(.04, .04, .03, 0xc9ccd6, x * .58, .035, z * .45))], .02)); g.add(top); g.move = (t) => { const k = t < .06 ? t / .06 : Math.exp(-(t - .06) * 5) * Math.cos((t - .06) * 24) , h = .22 + Math.max(-.12, k) * .95; c.scale.y = h / .3; top.position.y = h + .08; top.rotation.x = -.12 - Math.max(0, k) * .3; }; return g; },
    glove() { const g = new THREE.Group(), n = 5, bars = [], fist = solid([ball(.4, RED, 1, .95, .98, 0, 0, .3), ball(.17, 0xc41d18, 1, .8, 1.3, .26, .2, .22), rod(.24, .27, .2, PAPER, 0, 0, -.1, Math.PI / 2)], .022); g.add(solid([block(.62, .08, .74, 0x586072, 0, .04, -.1), rod(.1, .13, .98, 0x6c7486, 0, .52, -.16), block(.3, .42, .22, 0x4b5264, 0, .98, -.14), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => rod(.045, .045, .05, 0xc9ccd6, x * .24, .1, -.1 + z * .3))], .02)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const b = solid([block(.06, .62, .075, i % 2 ? 0xc48a52 : 0xb0713d)], .013); b.position.x = s * .045; b.s = s; b.i = i; g.add(b); bars.push(b); } g.add(fist); g.move = (t) => { const k = t < .07 ? t / .07 : t < .2 ? 1 : 1 - smooth((t - .2) / .6), reach = .4 + k * 2.1, each = reach / n, a = Math.asin(clamp(each / .62, 0, .98)); for (const b of bars) { b.position.set(b.s * .045, 1, .02 + each * (b.i + .5)); b.rotation.x = b.s * a; } fist.position.set(0, 1, .08 + reach); fist.scale.setScalar(1 + k * .25); }; return g; },
    bomb() { const g = new THREE.Group(), b = solid([ball(.36, 0x35384e, 1, 1, 1, 0, .37, 0), rod(.11, .13, .1, 0x8b90a3, 0, .75, 0), bar(V(0, .78, 0), V(.05, .92, 0), .035, 0xe8d5a8), bar(V(.05, .92, 0), V(.13, .99, 0), .035, 0xe8d5a8), ball(.075, 0x5d6280, 1.5, .8, .5, -.14, .53, .27)], .024); g.add(b); const sp = solid([ball(.07, YELLOW, 1, 1, 1)], .014); sp.position.set(.14, 1.01, 0); g.add(sp); g.move = (t, now) => { const lit = t < 1; b.scale.setScalar(lit ? 1 + Math.sin(t * 40) * .06 + t * .3 : 1); sp.scale.setScalar(lit ? 1.6 + Math.sin(now * 60) * .7 : .75 + Math.sin(now * 7) * .2); }; return g; },
  };
  const TALL = { spring: .5, glove: 1.4, bomb: 1 }, traps = []; let kind = 'spring';
  let asked = 0, back = -1; // back: when the bomb that went off is replaced
  function put(what, x, z, turn = 0) {
    x = clamp(x, -5, 5); z = clamp(z, -15.5, 2.6); while (traps.length) drop(traps[0]); // one at a time: a new one takes the old one's place
    const g = make[what](); g.position.set(x, 0, z); g.rotation.y = turn; g.move(9, 0); scene.add(g); traps.push({ what, x, z, turn, g, t: 9, born: 0, armed: .12 }); on.sound('put', .7); burst('dust', V(x, .1, z), 4, 1.4, .8); back = -1; Object.assign(spotNow, { x, z, turn });
  }
  const HOME = { x: 0, z: -4.6, turn: Math.PI }, spotNow = { ...HOME };
  function drop(t) { const i = traps.indexOf(t); if (i >= 0) traps.splice(i, 1); scene.remove(t.g); t.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); }
  const boost = (m) => 1 + Math.min(4, m.state === 'fly' ? m.hits : 0) * .2;
  function check(t, dt, now) {
    t.t += dt; t.born += dt; t.armed -= dt; t.g.move(t.t, now); const pop = Math.min(1, t.born / .16); t.g.scale.setScalar(pop * (1 + Math.sin(pop * Math.PI) * .25));
    if (t.what === 'bomb' && t.t < 1 && t.t > .42) { // off it goes
      const at = V(t.x, .5, t.z); drop(t); back = 1.4; on.sound('blast', 1); shake = still ? 0 : .42; burst('dust', at, 16, 6, 4); burst('star', at, 8, 6, 7); flash.position.copy(at); flashT = 0;
      for (const m of men) if (m.state === 'walk' || m.state === 'fly') { const c = mid(m), d = c.distanceTo(at); if (d > 3.6) continue; const k = 1.15 - d / 6, b = boost(m), a = Math.atan2(c.x - at.x, c.z - at.z - .5); launch(m, V(Math.sin(a) * 11 * k * b, 11.5 * k * b, Math.cos(a) * 11 * k * b), spinOf(V(Math.sin(a), 0, Math.cos(a)), 1.5), 'bomb'); }
      if (Math.hypot(tree.position.x - t.x, tree.position.z - t.z) < 4.2) fell(); return;
    }
    if (t.armed > 0) return; const fx = -Math.sin(t.turn + Math.PI), fz = -Math.cos(t.turn + Math.PI); let any = false;
    for (const m of men) {
      if (m.state !== 'walk' && m.state !== 'fly' || m.cool > 0) continue; const c = mid(m, tmp), dx = c.x - t.x, dz = c.z - t.z, low = m.state === 'walk' || c.y < (t.what === 'glove' ? 2 : .75); if (!low) continue; const along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx), b = boost(m) * rand(.92, 1.1);
      if (t.what === 'spring' && Math.abs(dx) < .85 && Math.abs(dz) < .75) { launch(m, V(fx * 7.6 * b, 14 * b, fz * 7.6 * b), spinOf(V(fx, 0, fz)), 'spring'); any = true; }
      else if (t.what === 'glove' && along > -.2 && along < 2.2 && side < .75) { launch(m, V(fx * 21 * b + rand(-1.5, 1.5), 9.6 * b, fz * 21 * b), spinOf(V(fx, 0, fz), 1.6), 'glove'); any = true; burst('star', V(c.x, 1.2, c.z), 5, 3, 4); freeze = still ? 0 : .06; }
      else if (t.what === 'bomb' && Math.hypot(dx, dz) < 1.15) { t.t = 0; t.armed = 9; on.sound('fuse', .7); return; }
    }
    if (any) { t.t = 0; t.armed = t.what === 'spring' ? .75 : 1; on.sound(t.what, 1); if (t.what === 'glove') on.sound('hit', .7); burst('dust', V(t.x, .2, t.z), 4, 2, 1.4); shake = Math.max(shake, still ? 0 : .1); }
  }

  // ---------- bits ----------
  const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? .45 : 1; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); }
  const kinds = { dust: [many(paint(new THREE.IcosahedronGeometry(.2, 2), 0xfff6e0), 44, .02), 44], star: [many(paint(new THREE.ExtrudeGeometry(starShape, { depth: .25, bevelEnabled: false }).scale(.12, .12, .12), YELLOW), 24, .016), 24], can: [many([rod(.07, .07, .22, 0xffffff), rod(.058, .058, .24, 0xe8e4ee)], 16, .012), 16], drop: [many(paint(new THREE.SphereGeometry(.09, 8, 6), 0xbfeaf2), 28, .014), 28] };
  const bits = Object.entries(kinds).flatMap(([k, [mesh, n]]) => Array.from({ length: n }, (_, i) => { if (k === 'can') mesh.setColorAt(i, new THREE.Color(pick([RED, YELLOW, 0x4a90d9, TEAL]))); return { k, mesh, i, t: 9, life: 1, p: V(), v: V(), e: new THREE.Euler(), s: 1 }; }));
  for (const [mesh, n] of Object.values(kinds)) show(mesh, n);
  function burst(k, at, n, speed, high = 2, dir) { for (const b of bits) { if (n <= 0) return; if (b.k !== k || b.t < b.life) continue; n--; b.t = 0; b.life = k === 'dust' ? rand(.35, .7) : k === 'can' ? 2 : rand(.5, .9); b.s = rand(.7, 1.3); b.p.copy(at); b.v.set(rand(-1, 1) * speed, rand(.3, 1) * high, rand(-1, 1) * speed); if (dir) b.v.add(dir); b.e.set(rand(0, 6), rand(0, 6), rand(0, 6)); } }
  const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true })); flash.visible = false; scene.add(flash); let flashT = 9;

  // ---------- the mechanic and his cat, seen from behind ----------
  const hero = new THREE.Group(), trunk = new THREE.Group(), face = new THREE.Group(); hero.position.set(2.9, 0, 2.5); hero.rotation.y = .25; scene.add(hero); hero.add(trunk); trunk.position.y = .92;
  { const robe = new THREE.CylinderGeometry(.27, .23, .62, 16).scale(1, 1, .74), skirt = new THREE.CylinderGeometry(.24, .36, .6, 16).scale(1, 1, .84), SK = 0xf2c199, HA = 0x25222b;
    trunk.add(solid([paint(robe, TEAL, 0, .34, 0), paint(skirt, TEAL, 0, -.2, 0), paint(new THREE.TorusGeometry(.235, .036, 8, 20).scale(1, .8, 1), 0xd9b070, 0, .05, 0, Math.PI / 2), paint(new THREE.TorusGeometry(.235, .036, 8, 20).scale(1, .8, 1), 0xc99c58, 0, .1, 0, Math.PI / 2), block(.16, .15, .02, 0x3c5fae, -.09, .42, .197, .03, 0, .1), block(.17, .16, .02, 0xe08a3a, .1, -.29, .285, -.12, 0, -.14), ...[-1, 1].flatMap((s) => [rod(.095, .125, .36, TEAL, s * .33, .42, .0, 0, 0, s * .62), rod(.055, .05, .3, SK, s * .34, .18, .04, -.3, 0, -s * .75), ball(.065, SK, 1, 1, 1, s * .235, .09, .07)])], .02));
    hero.add(solid([...[-1, 1].flatMap((s) => [rod(.08, .062, .5, SK, s * .14, .3, 0), block(.13, .06, .28, 0xc89055, s * .15, .03, -.03)])], .017)); face.position.y = .9; trunk.add(face);
    face.add(solid([rod(.07, .08, .16, SK, 0, -.2, 0), ball(.175, SK, .95, 1.12, 1, 0, -.02, -.01), ball(.2, HA, 1, .95, 1.02, 0, .045, .025), ball(.05, SK, .6, 1, .8, -.18, -.03, 0), ball(.05, SK, .6, 1, .8, .18, -.03, 0), rod(.045, .06, .12, HA, 0, .25, .04), ball(.1, HA, .8, 1.15, 1, 0, .37, .07, -.5), ball(.055, PAPER, 1.1, .5, 1.1, 0, .27, .04), ...[-.12, .1].map((x) => paint(new THREE.ConeGeometry(.05, .16, 5), HA, x, .02, .2, 2.6, 0, x * 3))], .019));
    trunk.add(solid([bar(V(-.2, -.12, .26), V(.42, .3, .3), .045, 0xb5743a), bar(V(.42, .3, .3), V(.62, .47, .27), .038, 0xb5743a), bar(V(-.2, -.12, .26), V(-.36, -.24, .24), .055, 0x8a3a2a)], .014)); }
  const cat = makeCat(false); cat.position.set(1.85, 0, 2.9); cat.rotation.y = Math.PI - .3; cat.scale.setScalar(1.15); scene.add(cat); let hop = 9;

  // ---------- drawing the people ----------
  const X = V(), Y = V(), Z = V(), F = V(), A = V(), B = V(), M = new THREE.Matrix4(), one = V(1, 1, 1);
  const at = (m, k, v) => v.set(m.p[k * 3], m.p[k * 3 + 1], m.p[k * 3 + 2]);
  function bone(mesh, n, m, a, b, color, size) { at(m, a, A); at(m, b, B); Y.subVectors(A, B).normalize(); X.crossVectors(Y, F); if (X.lengthSq() < .001) X.set(1, 0, 0); X.normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z).setPosition(A); if (size !== 1) M.scale(tmp.setScalar(size)); mesh.setMatrixAt(n, M); if (color) mesh.setColorAt(n, color); }
  const white = new THREE.Color(1, 1, 1);
  function drawMen() {
    let n = 0, l = 0, h = 0, b = 0, k = 0; for (const s of shirts) s.n = 0;
    for (const m of men) {
      if (m.state === 'gone') continue; const s = shirts[m.shirt], skin = skins[m.skin], size = m.state === 'lie' && m.t > 1.5 ? Math.max(.01, 1 - (m.t - 1.5) * 6) : 1;
      at(m, SL, A).add(at(m, SR, B)).multiplyScalar(.5); const top = A.clone(); X.subVectors(at(m, SR, B), at(m, SL, A)).normalize(); at(m, HL, A).add(at(m, HR, B)).multiplyScalar(.5); const low = A.clone(); Y.subVectors(top, low).normalize(); Z.crossVectors(X, Y).normalize(); X.crossVectors(Y, Z); F.copy(Z); const tx = X.clone(), ty = Y.clone();
      M.makeBasis(X, Y, Z).setPosition(low); if (size !== 1) M.scale(tmp.setScalar(size)); s.mesh.setMatrixAt(s.n++, M); parts.pelvis.setMatrixAt(n, M); parts.pelvis.setColorAt(n, s.legs);
      at(m, HEAD, B); Y.subVectors(B, top).normalize(); Z.crossVectors(tx, Y).normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z).setPosition(B); if (size !== 1) M.scale(tmp.setScalar(size)); parts.head.setMatrixAt(n, M); parts.head.setColorAt(n, skin);
      if (m.hat === 2) parts.band.setMatrixAt(b++, M);
      if (m.hat === 1) { if (!m.hatOff) { m.helP.copy(B); m.helQ.setFromRotationMatrix(M); parts.helmet.setMatrixAt(h++, M); } else if (m.looseT < 2.4) parts.helmet.setMatrixAt(h++, M.compose(m.helP, m.helQ, one)); }
      if (!m.rakeOff) { at(m, WR, A); m.rakeP.copy(A); m.rakeQ.setFromEuler(new THREE.Euler(-.25 + Math.sin(m.beat) * .05, m.turn, .05)); parts.rake.setMatrixAt(k++, M.compose(m.rakeP, m.rakeQ, one)); } else if (m.looseT < 2.4) parts.rake.setMatrixAt(k++, M.compose(m.rakeP, m.rakeQ, one));
      for (const [a, e, w] of [[SL, EL, WL], [SR, ER, WR]]) { bone(parts.uarm, l, m, a, e, s.sleeve, size); bone(parts.larm, l, m, e, w, skin, size); l++; } l -= 2;
      for (const [a, e, w] of [[HL, KL, FL], [HR, KR, FR]]) { bone(parts.uleg, l, m, a, e, s.legs, size); bone(parts.lleg, l, m, e, w, s.legs, size); parts.shoe.setMatrixAt(l, M); l++; } n++;
    }
    for (const s of shirts) show(s.mesh, s.n); show(parts.pelvis, n); show(parts.head, n); show(parts.helmet, h); show(parts.band, b); show(parts.rake, k); for (const q of ['uarm', 'larm', 'uleg', 'lleg', 'shoe']) show(parts[q], l);
  }

  // ---------- every frame ----------
  let W = 1, H = 1, eye = V(), look = V(), fov = 42, zoom = 0, freeze = 0, shake = 0, star = null, next = 0, left = 0, first = true, count = 0; const aim = V(0, 1, -10), mouse = { x: 0, y: 0, sx: 0, sy: 0 }, seen = V();
  const onScreen = (p) => { seen.copy(p).project(camera); return { x: (seen.x + 1) / 2 * W, y: (1 - seen.y) / 2 * H }; };
  function rest(m, metres, how) { m.state = how || 'lie'; m.t = 0; const c = mid(m); if (metres > 1.5) { on.landed(metres, onScreen(V(c.x, Math.max(c.y, 0) + 1.1, c.z)), how); if (metres > best) { best = metres; hop = 0; } } if (star === m) setTimeout(() => { if (star === m) star = null; }, 550); }
  let best = on.best || 0;
  const flew = (m) => { const c = mid(m, tmp); return Math.hypot(c.x - m.from.x, c.z - m.from.z); };

  function world(dt, now) {
    next -= dt; if (next <= 0) { const n = first ? 3 : pick([1, 1, 2, 3]); for (let i = 0; i < n; i++) enter(first ? -7 - i * 4 : -36 - i * rand(1, 2.2)); next = first ? .6 : rand(1, 2.1); first = false; if (count++ < 3) enter(-20 - count * 2.4); }
    for (const m of men) {
      if (m.state === 'gone') continue; m.t += dt; m.cool -= dt; m.met -= dt;
      if (m.state === 'walk') { let trap = null; for (const t of traps) if (t.z - m.z > .1 && t.z - m.z < 6 && Math.abs(t.x - m.x) < 3 && (!trap || t.z < trap.z)) trap = t; // nobody ever walks round one
        const goal = trap ? trap.x + m.lane * .2 : WAY(m.z) + m.lane * (m.z < -15 && m.z > -23 ? .6 : 1), dx = goal - m.x; m.z += m.speed * dt; m.x += clamp(dx, -1, 1) * dt * 1.4; m.turn += (clamp(dx, -1, 1) * .35 - m.turn) * dt * 5; m.beat += dt * m.speed * 3.1; m.o.set(m.p); pose(m); if (inStream(m.z)) for (let k = 1; k < 39; k += 3) m.p[k] += .2; if (m.z > 7.6) m.state = 'gone'; continue; }
      if (m.rakeOff && m.looseT < 3) { m.looseT += dt; for (const [p, v, q, s, lowest] of [[m.rakeP, m.rakeV, m.rakeQ, m.rakeS, .06], [m.helP, m.helV, m.helQ, m.helS, .02]]) { v.y -= G * dt; p.addScaledVector(v, dt); if (p.y < lowest) { p.y = lowest; v.y *= -.4; v.x *= .6; v.z *= .6; s.multiplyScalar(.5); } q.premultiply(q4.setFromEuler(new THREE.Euler(s.x * dt, s.y * dt, s.z * dt))); } }
      if (m.state === 'fly') {
        const c = mid(m, tmp).clone(), v = pace(m), fast = v.length();
        if (fast > 5) for (const w of men) if (w.state === 'walk' && Math.abs(w.z - c.z) < .7 && Math.abs(w.x - c.x) < .6 && c.y < 1.9) { launch(w, V(v.x * .7 + rand(-2, 2), Math.max(4.5, v.y * .5 + 5), v.z * .7), spinOf(v, 1.2), 'man'); on.sound('hit', .9); burst('star', V(w.x, 1.3, w.z), 4, 3, 3); }
        if (fast < 1.1 && !m.held) m.quiet += dt; else m.quiet = 0; if (m.quiet > .3 || m.t > 9) { if (guest !== m) rest(m, flew(m)); }
        if (Math.abs(c.x) > 60 || c.z < -110) { rest(m, flew(m)); m.state = 'gone'; }
      } else if (m.state === 'lie' && m.t > 1.66) { burst('dust', mid(m, tmp).clone().setY(.3), 4, 1.2, 1.4); m.state = 'gone'; if (guest === m) guest = null; m.held = false; }
    }
    left += dt; let guard = 0; while (left > STEP && guard++ < 8) { left -= STEP; for (const m of men) if (m.state === 'fly' || m.state === 'lie' || m.state === 'carried') tick(m); } if (guard >= 8) left = 0;
    if (back > 0 && (back -= dt) <= 0) put(kind, spotNow.x, spotNow.z, spotNow.turn);
    for (const t of [...traps]) check(t, dt, now);
    if (birdT >= 0) { birdT += dt; const k = birdT < 1.7 ? smooth(birdT / 1.7) * .4 : .4 + Math.min(1, (birdT - 1.7) / 4.6) ** 1.35 * .6; birdWay.getPointAt(Math.min(1, k), bird.position); birdWay.getTangentAt(Math.min(1, k), tv); bird.lookAt(tmp.copy(bird.position).add(tv)); if (birdT > 1.68 && guest && guest.state === 'fly') { guest.state = 'carried'; guest.t = 0; star = guest; on.sound('flap', 1); burst('dust', NEST, 5, 2, 2); } if (birdT > 6.3) { if (guest) { rest(guest, flew(guest), 'bird'); guest.state = 'gone'; guest.held = false; } guest = null; birdT = -1; bird.visible = false; } }
    if (treeT >= 0) { treeT += dt; const a = Math.min(1.5, treeT * treeT * 1.5); if (treeT < 4) { tree.rotation.set(0, 0, treeHit ? -1.5 + Math.abs(Math.sin((treeT - 1) * 11)) * .1 * Math.exp(-(treeT - 1) * 5) : -a); tree.scale.setScalar(1); } if (!treeHit && a >= 1.5) { treeHit = true; on.sound('blast', .5); on.sound('wood', 1); shake = still ? 0 : .35; for (let i = 0; i < 6; i++) burst('dust', V(-5 + i * 1.5, .2, -14.6), 3, 2, 2); for (const m of men) if (m.state === 'walk' && Math.abs(m.z + 14.6) < 1.8) launch(m, V(rand(-3, 3), rand(8, 11), m.z < -14.6 ? -6 : 6), V(rand(-8, 8), 2, rand(-8, 8)), 'tree'); } if (treeT > 4) { const k = smooth((treeT - 4) / .7); tree.rotation.z = 0; tree.scale.setScalar(Math.max(.01, k)); if (k === 1) { treeT = -1; treeWall.h = 8; } } }
  }
  function draw(dt) {
    const now = performance.now() / 1000; let w = dt; if (freeze > 0) { freeze -= dt; w = 0; } world(w, now); drawMen();
    for (const [i, f] of foams.entries()) { f.x += f.v * dt; if (f.x > 30) f.x = -30; foam.setMatrixAt(i, M.makeScale(f.w, 1, 1).setPosition(f.x, .05, f.z + Math.sin(now + i) * .04)); } show(foam, foams.length);
    for (const b of bits) { if (b.t < b.life) { b.t += dt; const k = b.t / b.life; b.v.y -= (b.k === 'dust' ? 2 : 13) * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .07) { b.p.y = .07; b.v.y *= -.45; b.v.x *= .8; b.v.z *= .8; } b.e.x += b.v.z * dt * 3; b.e.z -= b.v.x * dt * 3; b.mesh.setMatrixAt(b.i, M.compose(b.p, q4.setFromEuler(b.e), tmp.setScalar(k >= 1 ? 0 : b.s * (b.k === 'dust' ? Math.sin(Math.PI * Math.sqrt(k)) * 1.6 : k > .8 ? (1 - k) * 5 : 1)))); b.dead = false; } else if (!b.dead) { b.dead = true; b.mesh.setMatrixAt(b.i, M.makeScale(0, 0, 0)); } } for (const [mesh] of Object.values(kinds)) mesh.instanceMatrix.needsUpdate = true;
    flashT += dt; flash.visible = flashT < .22; if (flash.visible) { flash.scale.setScalar(1 + flashT * 13); flash.material.opacity = 1 - flashT / .22; }
    vendT += dt; vend.rotation.z = -Math.sin(Math.min(vendT, 1) * 22) * .16 * Math.exp(-vendT * 5); dozerT += dt; dozer.position.y = Math.abs(Math.sin(dozerT * 20)) * .12 * Math.exp(-dozerT * 5); sleeper.position.y = 1.82 + Math.max(0, Math.sin(Math.min(dozerT, .5) * 6.28)) * .7; sleeper.scale.y = 1 + Math.sin(now * 2) * .03;
    if (bird.visible) wings.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * -Math.sin(now * 9) * .55; });
    hop += dt; hero.position.y = hop < .9 ? Math.abs(Math.sin(hop * 7)) * .35 * (1 - hop / .9) : 0; trunk.position.y = .92 + Math.sin(now * 2.2) * .008; const who = star && star.state !== 'gone' ? mid(star) : null; if (who) { tv.copy(who).sub(hero.position).add(V(0, -1.7, 0)); const ya = Math.atan2(-tv.x, -tv.z) - hero.rotation.y, pi = Math.atan2(tv.y, Math.hypot(tv.x, tv.z)); face.rotation.y += (clamp(ya, -1.1, 1.1) - face.rotation.y) * Math.min(1, dt * 8); face.rotation.x += (clamp(pi, -.3, .8) - face.rotation.x) * Math.min(1, dt * 8); } else { face.rotation.y *= 1 - dt * 3; face.rotation.x *= 1 - dt * 3; } cat.head.rotation.y = -face.rotation.y * .8; cat.head.rotation.x = -face.rotation.x * .6; cat.tail.rotation.z = Math.sin(now * 2.6) * .45; cat.position.y = hero.position.y * .7;
    // the camera goes after whoever is flying well
    const flying = who && (star.state === 'fly' || star.state === 'carried' || star.state === 'lie') && (flew(star) > 3 || who.y > 3.5), far = who ? camera.position.distanceTo(who) : 0; zoom += ((flying && !still ? 1 : 0) - zoom) * Math.min(1, dt * (flying ? 2.6 : 2)); if (flying) aim.lerp(who, Math.min(1, dt * 7));
    if (who && star.state !== 'lie') on.live(flew(star)); else on.live(-1);
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 4); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 4); camera.position.set(eye.x + mouse.sx * .3, eye.y - mouse.sy * .14, eye.z);
    seen.copy(look); if (zoom > .01) seen.lerp(tv.copy(aim).sub(camera.position).normalize().multiplyScalar(look.distanceTo(eye)).add(camera.position), zoom * .72); camera.lookAt(seen); const f = fov - zoom * clamp((far - 9) * .75, 0, 21); if (Math.abs(camera.fov - f) > .02) { camera.fov += (f - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }
    if (shake > .003) { camera.rotateZ(rand(-.05, .05) * shake); camera.rotateX(rand(-.08, .08) * shake); camera.rotateY(rand(-.08, .08) * shake); shake *= Math.exp(-dt * 8); }
    camera.updateMatrixWorld(); renderer.render(scene, camera);
  }
  function resize() {
    W = box.clientWidth || 1; H = box.clientHeight || 1; renderer.setSize(W, H, false); const a = W / H; camera.aspect = a; const tall = a < 1; fov = tall ? 55 : 42; eye.set(0, tall ? 4.5 : 3.9, tall ? 9.4 : 8.6); look.set(0, tall ? 1 : 2.35, -8);
    hero.position.set(tall ? 2.1 : 3.25, 0, tall ? -.4 : .9); cat.position.set(tall ? 1.45 : 2.3, 0, tall ? .3 : 1.5);
    if (W > 900) camera.setViewOffset(W, H, -W * .115, 0, W, H); else camera.clearViewOffset(); camera.fov = fov; camera.updateProjectionMatrix(); camera.position.copy(eye); camera.lookAt(look); camera.updateMatrixWorld(); renderer.render(scene, camera);
  }

  // ---------- putting traps down: point, and drag to turn ----------
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(V(0, 1, 0), 0), spot = V(); let down = null, ghost = null, over = false;
  const glass = { spring: null, glove: null, bomb: null }; for (const k in glass) { const g = make[k](); g.move(9, 0); g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.material = o.material === inkMat ? new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, transparent: true, opacity: .5 }) : new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, transparent: true, opacity: .55 }); } }); const arrow = solid([block(.12, .02, .7, PAPER, 0, .03, 1.5), paint(new THREE.CylinderGeometry(.001, .26, .4, 3).rotateX(Math.PI / 2).scale(1, .08, 1), PAPER, 0, .03, 2)], .02); if (k !== 'bomb') g.add(arrow); g.visible = false; scene.add(g); glass[k] = g; }
  function find(e) { const b = canvas.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, camera); const hit = ray.ray.intersectPlane(ground, spot); return hit && spot.z > -17 && spot.z < 4 && Math.abs(spot.x) < 7 ? spot : null; }
  function preview(x, z, turn) { for (const k in glass) glass[k].visible = false; if (x === undefined) return; const g = glass[kind]; g.visible = true; g.position.set(clamp(x, -5, 5), 0, clamp(z, -15.5, 2.6)); g.rotation.y = turn; }
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; const s = find(e); if (!s) return; down = { x: s.x, z: s.z, turn: Math.PI, cx: e.clientX, cy: e.clientY }; preview(s.x, s.z, Math.PI); if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !still) { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = Math.min(1, e.clientY / innerHeight * 2 - 1); } const s = find(e); if (!down) { canvas.style.cursor = s ? 'none' : 'default'; preview(...(s && e.pointerType === 'mouse' ? [s.x, s.z, Math.PI] : [])); return; } if (Math.hypot(e.clientX - down.cx, e.clientY - down.cy) > 16 && s) down.turn = Math.atan2(s.x - down.x, s.z - down.z); preview(down.x, down.z, down.turn); });
  canvas.addEventListener('pointerup', () => { if (!down) return; asked++; put(kind, down.x, down.z, down.turn); on.put(); down = null; preview(); wake(); });
  canvas.addEventListener('pointercancel', () => { down = null; preview(); }); canvas.addEventListener('pointerleave', () => { if (!down) preview(); });

  new ResizeObserver(resize).observe(box); resize();
  let last = 0, running = false, onPage = true, slow = 0, mayRun = !still;
  const loop = (t) => { if (!running) return; const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; draw(dt); slow += dt > .026 ? 1 : -.5; if (slow < 0) slow = 0; if (slow > 70) { slow = 0; if (ratio > 1) { ratio = Math.max(1, ratio - .4); renderer.setPixelRatio(ratio); resize(); } else if (sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.setScalar(1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } } requestAnimationFrame(loop); };
  function wake() { if (still && asked) mayRun = true; const go = onPage && !document.hidden && mayRun; if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); } else if (!go) running = false; }
  new IntersectionObserver(([e]) => { onPage = e.isIntersecting; wake(); }).observe(box); document.addEventListener('visibilitychange', wake);
  { const hidden = [flash, bird, ...Object.values(glass)]; for (const o of hidden) o.visible = true; renderer.compile(scene, camera); for (const o of hidden) o.visible = false; } // so that the first bang doesn't stop the picture
  put('spring', 0, -4.6, Math.PI); wake(); if (still) draw(.016);
  return { swap(k) { kind = k; asked++; put(k, spotNow.x, spotNow.z, spotNow.turn); wake(); }, put, step(s) { for (let i = 0; i < s * 60; i++) draw(1 / 60); }, info: renderer.info, men, traps, set best(v) { best = v; }, get ratio() { return ratio; }, stop() { mayRun = false; running = false; }, launch, V };
}
