// 動画用の見せ場の面。物理は使わず、穴が通った所の物が決まった式で落ちる(何度撮っても同じ絵になる)
// show.html?n=70|80|90|100&t=秒   window.show.at(秒) で好きな時刻の絵を描く
import * as THREE from 'three';
import { ITEMS } from '../src/items.js';
import { glossMaterial, studio, peek } from '../src/gloss.js';
import { Crowd } from '../src/crowd.js';
import { ground } from '../src/ground.js';
const A = new URLSearchParams(location.search), N = +(A.get('n') || 100), { PI, cos, sin, floor, max, min, sqrt, hypot, round } = Math, TAU = PI * 2;
// 見せ場だけの巨大な物
const big = (id, of, k) => { const b = ITEMS[of], d = { ...b, id, of, k, need: b.need * k }; for (const p of ['r', 'h', 'len', 'x', 'y', 'z']) if (b[p]) d[p] = b[p] * k; d.half = b.half * k; d.reach = b.reach * k; ITEMS[id] = d; return id; };
ITEMS.whale = { id: 'whale', name: 'くじら', shape: 'whale', x: 26, y: 9, z: 12, half: 4.3, reach: 13, need: 6 };
const X = (of, k) => { const id = of + 'x' + k; return ITEMS[id] ? id : big(id, of, k); };

const out = []; // {id,x,y,z,r(向き)}
const put = (id, x, z, y = 0, r = 0) => out.push({ id, x, z, y: y + ITEMS[id].half, r });
const silo = (id, x, z, R, H, o = {}) => { const d = ITEMS[id], w = (d.shape === 'box' ? d.x : d.r * 2) * 1.03, dy = d.shape === 'ball' ? d.r * 1.76 : d.half * 2, L = round(H / dy); for (let k = 0; k < L; k++) { const q = R * (o.taper ? 1 - o.taper * k / L : 1) * (o.wave ? 1 + o.wave * sin(k / L * PI * (o.turns ?? 3)) : 1), n = max(3, floor(TAU * q / w)), id2 = o.mix && floor(k / (o.band ?? 4)) % 2 ? o.mix : id; for (let i = 0; i < n; i++) { const a = (i + (k % 2) / 2) / n * TAU + (o.spin ?? 0) * k; put(id2, x + cos(a) * q, z + sin(a) * q, k * dy, -a + PI / 2); } } return L * dy; };
const fishTower = (id, x, z, H, R0 = 1, o = {}) => { const d = ITEMS[id], L = round(H / d.y); for (let k = 0; k < L; k++) { const R = d.x * R0 * (o.wave ? 1 + o.wave * sin(k / L * PI * 4) : 1), n = floor(TAU * (R - d.x * 0.45) / d.z * 0.95); for (let i = 0; i < n; i++) { const a = (i + (k % 2) / 2) / n * TAU + k * (o.spin ?? 0.05); put(id, x + cos(a) * R, z + sin(a) * R, k * d.y, PI - a); } } return L * d.y; };
const block = (id, x, z, nx, nz, ny, step = 0) => { const d = ITEMS[id], gx = (d.x ?? d.r * 2) * 1.02, gz = (d.z ?? d.r * 2) * 1.02; for (let k = 0; k < ny; k++) { const s = floor(k * step), a = nx - s * 2, b = nz - s * 2; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) if (!k || i < 1 || j < 1 || i >= a - 1 || j >= b - 1 || k >= ny - 1 || step) put(id, x + (i - (a - 1) / 2) * gx, z + (j - (b - 1) / 2) * gz, k * d.half * 2); } return ny * d.half * 2; };
const pyramid = (id, x, z, n) => { const r = ITEMS[id].r, g = r * 2.02; for (let k = 0; k < n; k++) for (let i = 0; i < n - k; i++) for (let j = 0; j < n - k; j++) if (!k || !i || !j || i === n - k - 1 || j === n - k - 1) put(id, x + (i - (n - k - 1) / 2) * g, z + (j - (n - k - 1) / 2) * g, k * r * 1.43); };
const ring = (id, x, z, R, n, o = {}) => { for (let i = 0; i < n; i++) { const a = (o.a0 ?? 0) + i / n * TAU; for (let k = 0; k < (o.st ?? 1); k++) put(id, x + cos(a) * R, z + sin(a) * R, k * ITEMS[id].half * 2, -a + (o.rad ? 0 : PI / 2)); } };
const near = (id) => { const d = ITEMS[id]; return max(d.r ?? 0, d.reach); };
// 残りの床を、帯ごとに違う食べ物で敷きつめる
const carpet = (ids, W, H, goal, keep) => { keep.push([L.path[0][0], L.path[0][1], L.r[0] * 1.3]); const left = goal - out.length, area = W * H * 4, g0 = sqrt(area * 0.78 / left), zones = keep; let c = 0; for (let z = -H + g0; z < H - g0 / 2; z += g0 * 0.9) for (let x = -W + g0 * (c++ % 2 ? 1 : 0.5); x < W - g0 / 2; x += g0) { if (zones.some(([a, b, r]) => hypot(a - x, b - z) < r)) continue; const v = sin(x * 0.055 + 1) + sin(z * 0.06) + sin((x * 0.6 + z) * 0.035 + 2), id = ids[floor((v + 3) / 6 * ids.length * 0.999)]; put(id, x, z, 0, x * 0.4); } };

// [床の半幅, 床の色, 穴の始まり(半径), 道すじ, 作り方, 目標の個数]
const STAGES = {
  70: { name: '魚の摩天楼', W: 50, H: 66, floor: 2, goal: 9000, r: [3.2, 5.4], path: [[0, 52], [-8, 36], [0, 18], [0, 2], [18, -4], [30, -20]], build() {
    const F = X('aji', 2), z = [[0, 0, 13]]; fishTower(F, 0, 0, 46, 1.5, { wave: 0.18 });
    for (const s of [-1, 1]) { fishTower(F, s * 30, -20, 34, 1.15); fishTower('aji', s * 22, 26, 20, 1.6, { wave: 0.2 }); silo(X('ikura', 3), s * 40, 14, 4.2, 26); silo(X('maguro', 2.4), s * 34, -48, 6, 30, { mix: X('salmon', 1.7) }); z.push([s * 30, -20, 8], [s * 22, 26, 6.5], [s * 40, 14, 7], [s * 34, -48, 10]); put(X('tako', 3), s * 13, -34, 0, s * 0.3); z.push([s * 13, -34, 7]); }
    silo(X('maguro', 2), 0, -52, 7, 34, { wave: 0.25 }); z.push([0, -52, 11]); return [['aji', X('maguro', 1.3), X('ikura', 1.6), 'aji', X('salmon', 1.1)], z]; } },
  80: { name: '肉の大宮殿', W: 58, H: 76, floor: 1, goal: 13000, r: [3.8, 6.4], path: [[0, 62], [10, 44], [0, 24], [0, 4], [-20, -4], [-32, -22]], build() {
    const z = [[0, -2, 21]]; const h = block(X('hamburg', 2.4), 0, -2, 9, 9, 12, 0.34); put(X('chicken', 7), 0, -2, h);
    for (const s of [-1, 1]) { for (const q of [-1, 1]) { silo(X('hamburg', 2.6), s * 24, -2 + q * 22, 4.6, 36, { mix: X('meatball', 5) }); put(X('chicken', 4), s * 24, -2 + q * 22, 37); z.push([s * 24, -2 + q * 22, 8.5]); } silo(X('meatball', 5), s * 45, 4, 5, 40, { wave: 0.25 }); pyramid(X('karaage', 3.4), s * 42, 42, 8); pyramid(X('meatball', 5), s * 42, -46, 7); z.push([s * 45, 4, 9], [s * 42, 42, 15], [s * 42, -46, 13]); }
    silo(X('hamburg', 3), 0, -56, 8, 44, { wave: 0.2 }); z.push([0, -56, 13]); ring(X('bonemeat', 2.6), 0, -2, 17.5, 26, { rad: true }); return [[X('karaage', 1.7), X('wiener', 1.7), X('meatball', 2.6), X('hamburg', 1.4), X('karaage', 1.7)], z]; } },
  90: { name: 'くだもの大神殿', W: 66, H: 86, floor: 0, goal: 20500, r: [4.4, 7.4], path: [[0, 70], [-12, 50], [0, 30], [0, 6], [22, 0], [38, -18]], build() {
    const z = [[0, 0, 19]]; silo(X('apple', 2.6), 0, 0, 12, 60, { wave: 0.22, turns: 4, mix: X('mikan', 3.5), band: 5 }); put(X('watermelon', 6), 0, 0, 60);
    for (const s of [-1, 1]) { for (const q of [-1, 1]) { silo(X('peach', 3), s * 28, q * 30, 6, 44, { mix: X('lemon', 4), band: 3 }); put(X('pineapple', 6), s * 28, q * 30, 44); z.push([s * 28, q * 30, 10.5]); } silo(X('watermelon', 1.5), s * 50, 0, 6.5, 50, { taper: 0.25 }); pyramid(X('mikan', 5), s * 50, 52, 9); pyramid(X('strawberry', 7), s * 50, -54, 9); z.push([s * 50, 0, 11], [s * 50, 52, 18], [s * 50, -54, 18]); }
    silo(X('watermelon', 1.7), 0, -62, 10, 58, { wave: 0.18 }); z.push([0, -62, 15]); ring(X('pineapple', 3), 0, 0, 16.5, 20); return [[X('strawberry', 2.2), X('mikan', 1.6), X('kiwi', 1.9), X('apple', 1.2), X('lemon', 1.6), X('strawberry', 2.2)], z]; } },
  100: { name: 'くじらの大海原', W: 78, H: 102, floor: 2, goal: 37000, r: [5.5, 17], cam: 6.4, path: [[0, 84], [-14, 66], [0, 46], [0, 30], [0, 10], [0, -4]], build() {
    const z = [[0, -4, 30], [-26, -4, 18], [26, -4, 18]]; put(X('whale', 2.7), 0, -4, 0, 0.1);
    for (const s of [-1, 1]) { fishTower(X('aji', 3), s * 40, 38, 52, 1.35, { wave: 0.2 }); fishTower(X('aji', 3.4), s * 34, -58, 66, 1.4, { wave: 0.16 }); silo(X('maguro', 4), s * 60, -26, 9, 58, { mix: X('salmon', 2.8) }); silo(X('ikura', 5), s * 64, 66, 7, 46); put(X('whale', 1.1), s * 58, 12, 0, s > 0 ? 2.0 : 1.1); put(X('tako', 5), s * 20, 34, 0, s * 0.3); z.push([s * 40, 38, 13], [s * 34, -58, 15], [s * 60, -26, 15], [s * 64, 66, 12], [s * 58, 12, 15], [s * 20, 34, 9]); }
    silo(X('maguro', 4), 0, -80, 13, 70, { wave: 0.2 }); z.push([0, -80, 19]); return [[X('aji', 1.5), X('maguro', 1.7), X('salmon', 1.4), X('ikura', 2.2), X('aji', 1.5), X('ebifry', 1.8)], z]; } },
};
const L = STAGES[N], res = L.build(); carpet(res[0], L.W, L.H, L.goal, res[1]);

const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), PR = +(A.get('pr') || devicePixelRatio); r.setPixelRatio(PR); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.VSMShadowMap;
const s = new THREE.Scene(); s.environment = studio(r); s.environmentIntensity = 0.75; s.add(new THREE.HemisphereLight('#fff8ee', '#d9a884', 1.5));
const sun = new THREE.DirectionalLight('#fff0d6', 2.7); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 3; sun.shadow.blurSamples = 8; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.06; s.add(sun, sun.target);
const holeU = { value: new THREE.Vector3() }, holed = (m) => { m.onBeforeCompile = (q) => { q.uniforms.uHole = holeU; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;uniform vec3 uHole;').replace('#include <clipping_planes_fragment>', 'if(distance(vWp.xz,uHole.xy)<uHole.z)discard;\n#include <clipping_planes_fragment>'); }; return m; };
const g = ground(L.W + 1, L.H + 1, L.floor, holed); s.add(g); s.background = g.userData.out;
// 猫の穴
const cat = new THREE.Group(); s.add(cat); { const fur = new THREE.MeshStandardMaterial({ color: '#2a2533', roughness: 0.5 }), flat = (geo, m, y) => { const o = new THREE.Mesh(geo.rotateX(-PI / 2), m); o.position.y = y; cat.add(o); return o; };
  cat.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 0.9, 3, 64, 1, true).translate(0, -1.5, 0), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying float d;void main(){d=-position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float d;void main(){gl_FragColor=vec4(mix(vec3(.30,.13,.42),vec3(.05,.02,.13),smoothstep(0.,1.4,d)),1.);\n#include <colorspace_fragment>\n}' }))); flat(new THREE.CircleGeometry(0.95, 48), new THREE.MeshBasicMaterial({ color: '#12082a' }), -3);
  flat(new THREE.RingGeometry(1, 1.24, 80), fur, 0.05); flat(new THREE.RingGeometry(1.07, 1.17, 80), new THREE.MeshBasicMaterial({ color: '#ffc534' }), 0.06);
  for (const q of [-1, 1]) for (const [k, m, y] of [[1, fur, 0.045], [0.55, new THREE.MeshStandardMaterial({ color: '#ff9fb0' }), 0.055]]) { const t = new THREE.Shape(); t.moveTo(-0.46 * k, 1.1); t.lineTo(-0.08 * k, 1.1 + 0.74 * k); t.quadraticCurveTo(0, 1.1 + 0.86 * k, 0.08 * k, 1.1 + 0.74 * k); t.lineTo(0.46 * k, 1.1); flat(new THREE.ShapeGeometry(t), m, y).rotation.y = -q * 0.62; }
  for (const q of [-1, 1]) { flat(new THREE.CircleGeometry(0.17, 32), new THREE.MeshBasicMaterial({ color: '#ffe45c' }), -1).position.set(q * 0.32, -0.9, -0.15); flat(new THREE.CircleGeometry(0.085, 24), new THREE.MeshBasicMaterial({ color: '#1a1026' }), -1).position.set(q * 0.32, -0.86, -0.13); } }

// 穴の動き。DUR秒で道すじを通り、少しずつ大きくなる
const DUR = 10, curve = new THREE.CatmullRomCurve3(L.path.map(([x, z]) => new THREE.Vector3(x, 0, z))), V = new THREE.Vector3(), holeAt = (t) => { const k = max(0, min(1, t / DUR)); curve.getPoint(k, V); return { x: V.x, z: V.z, r: L.r[0] + (L.r[1] - L.r[0]) * k }; };
const STEP = 1 / 30, trail = Array.from({ length: DUR / STEP + 1 }, (_, i) => holeAt(i * STEP)), groups = {};
for (const o of out) { const d = ITEMS[o.id]; o.t = 1e9; for (let i = 0; i < trail.length; i++) { const h = trail[i], q = hypot(o.x - h.x, o.z - h.z); if (q < h.r * 0.86 && near(o.id) * 0.62 < h.r) { o.t = i * STEP + max(0, o.y - d.half) * 0.004; break; } } (groups[o.id] ??= []).push(o); }
const crowd = new Crowd(s, glossMaterial(), Object.fromEntries(Object.entries(groups).map(([k, v]) => [k, v.length]))), cam = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 1, 900), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), K = new THREE.Vector3(), E = new THREE.Euler(0, 0, 0, 'YXZ');
export function at(t, view = {}) {
  const h = holeAt(t); holeU.value.set(h.x, h.z, h.r); cat.position.set(h.x, 0, h.z); cat.scale.set(h.r, h.r, h.r);
  const far = view.far ?? 0, D = (12 + h.r * (L.cam ?? 4.8)) * 1.35 * (1 - far) + L.H * 2.6 * far, lx = h.x * 0.8 * (1 - far), lz = (h.z * 0.92 - h.r * 1.1) * (1 - far); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.position.set(lx, D * 0.8, lz + D * 0.6); cam.lookAt(lx, h.r * 0.4, lz);
  const sp = min(150, D * 0.95), c = sun.shadow.camera; c.left = c.bottom = -sp; c.right = c.top = sp; c.near = 1; c.far = sp * 6; c.updateProjectionMatrix(); sun.position.set(lx - sp * 0.7, sp * 1.5, lz - sp * 0.45); sun.target.position.set(lx, 0, lz);
  let eaten = 0; crowd.begin(cam, innerHeight * PR / 2);
  for (const gr of crowd.g) for (const o of groups[gr.id]) { let { x, y, z } = o, k = 1, tilt = 0; const a = t - o.t; if (a > 0) { y -= 22 * a * a + 2 * a; const pull = min(1, a * 1.4); x += (h.x - x) * pull * 0.5; z += (h.z - z) * pull * 0.5; if (y < -h.r * 2.8 - gr.d.half) { eaten++; continue; } k = y < 0 ? max(0.1, 1 + y / (h.r * 5)) : 1; tilt = min(1.2, a * 1.5) * ((o.x * 7 + o.z) % 2 > 1 ? 1 : -1); if (y < gr.d.half) eaten++; }
    E.set(tilt * 0.6, o.r, (gr.d.shape === 'cap' ? PI / 2 : 0) + tilt); M.compose(P.set(x, y, z), Q.setFromEuler(E), K.setScalar(k)); crowd.add(gr, x, y, z, M, k); }
  crowd.end(); P.set(h.x, 0, h.z).project(cam); const hd = cam.position.distanceTo(K.set(h.x, 0, h.z)); peek.value.set((P.x + 1) / 2 * innerWidth * PR, (P.y + 1) / 2 * innerHeight * PR, far < 0.1 ? h.r * 2 / hd * innerHeight / 2 / Math.tan(cam.fov * PI / 360) * PR : 0, hd - h.r * 1.4 - 3);
  r.render(s, cam); return { eaten, tri: crowd.tri };
}
const t0 = performance.now(), i0 = at(+(A.get('t') || 0), { far: +(A.get('far') || 0) }); window.show = { at, total: out.length, name: L.name, DUR }; window.info = { n: N, name: L.name, total: out.length, high: round(max(...out.map((o) => o.y))), field: `${L.W * 2}x${L.H * 2}`, ...i0, ms: performance.now() - t0 | 0 }; document.title = 'ok';
