// 食べ物の形と色。すべて計算で描くオリジナル(画像素材なし)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ITEMS } from './items.js';
const C = (h) => new THREE.Color(h);
const mixc = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
const DEF = [0.35, 0.15, 6, 0.25];
function paint(g, fn, mat = DEF) {
  if (g.index) g = g.toNonIndexed(); // 部品をつなげるため形式をそろえる
  const p = g.attributes.position, c = new Float32Array(p.count * 3), v = new THREE.Vector3();
  const f = typeof fn === 'function' ? fn : () => C(fn);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = f(v); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv');
  const m = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) m.set(mat, i * 4); g.setAttribute('aMat', new THREE.BufferAttribute(m, 4)); return g;
}
const flat = (h) => { const c = C(h); return () => c; };
const S = (r, w = 18, h = 12) => new THREE.SphereGeometry(r, w, h);
const smooth = (pts, k = 22) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(k).map((v) => [Math.max(0, v.x), v.y]);
const lathe = (pts, n = 24) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
const LEAF = [0.55, 0.4, 9, 0.5];
const leaf = (len, wid, col, tilt, a, y = 0, off = 0) => { const g = new THREE.ConeGeometry(wid, len, 5); g.scale(1, 1, 0.35); g.translate(0, len / 2 + off, 0); g.rotateX(tilt); g.rotateY(a); g.translate(0, y, 0); return paint(g, flat(col), LEAF); };
const star = (n, len, wid, col, tilt, y) => Array.from({ length: n }, (_, i) => leaf(len, wid, col, tilt, i / n * Math.PI * 2, y));
const stem = (r, h, y, col) => paint(new THREE.CylinderGeometry(r * 0.8, r, h, 7).translate(0, y + h / 2, 0), flat(col));
const warp = (g, fn) => { const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };

const make = {
  blueberry({ r }) {
    return [paint(S(r, 20, 14), (v) => mixc(C('#2c3b98'), C('#7387d8'), v.y / r * 0.5 + 0.35), [0.6, 0.12, 9, 0.35]), ...star(5, r * 0.42, r * 0.2, '#27317c', 1.15, r * 0.9)];
  },
  tomato({ r }) {
    return [paint(S(r, 22, 15), (v) => mixc(C('#e0231c'), C('#ff5a3a'), v.y / r * 0.5 + 0.3), [0.16, 0.05, 4, 0.45]), ...star(5, r * 0.75, r * 0.17, '#3f9a35', 1.35, r * 0.93), stem(r * 0.08, r * 0.35, r * 0.9, '#3f9a35')];
  },
  strawberry({ r }) {
    const k = (t) => (t > 0.12 ? Math.pow((1 - t) / 0.88, 0.25) : 1) * Math.pow(Math.max(0, t), 0.62) * 1.04; // 下がとがる形
    const prof = Array.from({ length: 19 }, (_, i) => { const t = i / 18; return [r * 0.92 * k(t), (t * 2 - 1) * r]; });
    const seeds = []; for (let i = 0; i < 40; i++) { const t = 0.1 + i / 40 * 0.78, a = i * 2.4, q = r * 0.92 * k(t); seeds.push(paint(S(r * 0.06, 5, 4).scale(0.7, 1.2, 0.4).translate(0, 0, q).rotateY(a).translate(0, (t * 2 - 1) * r, 0), flat('#ffe08a'), [0.4, 0, 1, 0.2])); }
    const all = [paint(lathe(prof, 24), (v) => mixc(C('#d30f28'), C('#ff4444'), v.y / r * 0.4 + 0.4), [0.2, 0.25, 9, 0.45]), ...seeds, ...star(6, r * 0.62, r * 0.17, '#4aa83c', 1.45, r * 0.94), stem(r * 0.06, r * 0.22, r * 0.92, '#6fae4a')];
    return all.map((g) => g.rotateX(-1.05));
  },
  shiitake({ r, h }) {
    const cap = lathe([[0, h * 0.5], [r * 0.45, h * 0.46], [r * 0.8, h * 0.3], [r, h * 0.02], [r * 0.93, -h * 0.1], [r * 0.3, -h * 0.02], [0, 0]].reverse(), 20);
    const dots = Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, q = Math.sqrt((i + 1) / 17) * 0.9; return paint(S(r * 0.07, 6, 4).scale(1, 0.4, 1).translate(Math.cos(a) * q * r, h * (0.51 - q * q * 0.32), Math.sin(a) * q * r), flat('#e9cfa4'), [0.9, 0.3, 20, 0.1]); });
    return [paint(cap, (v) => v.y < 0.01 && Math.hypot(v.x, v.z) < r * 0.9 ? C('#f3dfbd') : mixc(C('#7a4a2a'), C('#a86d41'), v.y / h * 2), [0.62, 0.5, 7, 0.1]), ...dots, paint(new THREE.CylinderGeometry(r * 0.26, r * 0.3, h * 0.55, 10).translate(0, -h * 0.22, 0), flat('#f6e6c8'))];
  },
  mikan({ r }) {
    const g = S(r, 26, 18).scale(1, 0.9, 1).translate(0, -r * 0.1, 0);
    return [paint(g, (v) => mixc(C('#f57c0a'), C('#ffb02e'), v.y / r * 0.5 + 0.35), [0.36, 0.5, 26, 0.4]), leaf(r * 0.8, r * 0.26, '#3f9a35', 1.25, 0.6, r * 0.78), stem(r * 0.09, r * 0.16, r * 0.75, '#5d7a2a')];
  },
  carrot({ r, len }) { // 長さ方向は y。葉も当たり判定の長さに収める
    const L = len / 2, b = [[0, -L], [r * 0.25, -L * 0.95], [r * 0.55, -L * 0.6], [r * 0.85, 0], [r * 1.05, L * 0.42], [r * 0.85, L * 0.58], [0, L * 0.62]];
    return [paint(lathe(smooth(b), 20), (v) => (Math.sin(v.y * 26) > 0.86 ? C('#d95a0c') : mixc(C('#ff7a1c'), C('#ff9838'), v.y / L)), [0.5, 0.35, 10, 0.2]), ...[0, 1, 2, 3, 4].map((i) => leaf(L * 0.5, r * 0.3, i % 2 ? '#4fb04a' : '#358c36', i ? 0.4 : 0, i * 1.57, L * 0.56))];
  },
  nasu({ r, len }) {
    const L = len / 2;
    return [paint(lathe(smooth([[0, -L], [r * 0.6, -L * 0.94], [r * 1.02, -L * 0.62], [r * 1.05, -L * 0.3], [r * 0.8, L * 0.35], [r * 0.6, L * 0.72], [0, L * 0.8]]), 26), (v) => mixc(C('#4b2382'), C('#6b38a6'), v.y / L * 0.5 + 0.4), [0.13, 0.04, 4, 0.2]),
      paint(new THREE.ConeGeometry(r * 0.78, L * 0.42, 6).translate(0, L * 0.72, 0), flat('#5e9b46')), stem(r * 0.16, L * 0.2, L * 0.82, '#4c7f38')];
  },
  apple({ r }) {
    const g = warp(S(r, 32, 24), (v) => { const d = Math.hypot(v.x, v.z) / r; if (v.y > 0) v.y -= r * 0.28 * Math.exp(-d * d * 9); v.x *= 1 + v.y / r * 0.06; v.z *= 1 + v.y / r * 0.06; });
    return [paint(g, (v) => mixc(C('#c81428'), C('#ff5648'), v.y / r * 0.5 + 0.3 + Math.sin(Math.atan2(v.z, v.x) * 7) * 0.1), [0.18, 0.05, 14, 0.3]), stem(r * 0.06, r * 0.4, r * 0.62, '#6d4a26'), leaf(r * 0.55, r * 0.17, '#4aa83c', 1.0, 0.8, r * 0.85)];
  },
  corn({ r, len }) {
    const L = len / 2, k = [];
    for (let j = 0; j < 13; j++) for (let i = 0; i < 11; i++) { const y = -L * 0.35 + j * L * 0.1, t = j / 12, rad = r * (0.86 - t * t * 0.45), a = (i + (j % 2) * 0.5) / 11 * Math.PI * 2; k.push(paint(S(r * 0.25, 5, 4).translate(Math.cos(a) * rad, y, Math.sin(a) * rad), flat((i * 7 + j * 3) % 5 ? '#ffd035' : '#ffe272'))); }
    const husk = [0, 1, 2, 3].map((i) => { const g = S(r * 0.9, 8, 6).scale(0.75, 1.75, 0.35).translate(0, -L * 0.42, r * 0.62).rotateY(i * Math.PI / 2 + 0.4); return paint(g, flat(i % 2 ? '#7cc24e' : '#5cab3d')); });
    return [paint(lathe([[0, -L * 0.6], [r * 0.8, -L * 0.4], [r * 0.8, L * 0.4], [0, L * 0.97]], 12), flat('#f5b91f')), ...k, ...husk, stem(r * 0.25, L * 0.35, -L, '#7cc24e')];
  },
  pineapple({ r, h }) {
    const H = h / 2, top = H * 0.35, eyes = [];
    for (let j = 0; j < 6; j++) for (let i = 0; i < 11; i++) { const y = -H * 0.85 + j * H * 0.21, rad = r * (0.93 - ((j - 2.5) / 6) ** 2 * 0.7), a = (i + (j % 2) * 0.5) / 11 * Math.PI * 2;
      eyes.push(paint(new THREE.ConeGeometry(r * 0.23, r * 0.16, 4).rotateX(Math.PI / 2).translate(0, y, rad).rotateY(a), (v) => Math.hypot(v.x, v.z) > rad + r * 0.05 ? C('#b86a14') : C('#ffc534'))); }
    const lv = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) lv.push(leaf(H * (0.68 - j * 0.04), r * 0.17, j % 2 ? '#3f9a4a' : '#2f7f45', 0.85 - j * 0.36, i / 6 * Math.PI * 2 + j * 0.5, top - 0.08));
    return [paint(lathe([[0, -H], [r * 0.7, -H * 0.97], [r * 0.95, -H * 0.4], [r * 0.85, H * 0.12], [r * 0.5, top], [0, top]], 20), flat('#e8981c')), ...eyes, ...lv];
  },
  pumpkin({ r, h }) {
    const g = warp(S(1, 80, 24), (v) => { const a = Math.atan2(v.z, v.x), k = 0.9 + 0.1 * Math.abs(Math.cos(a * 5)); const d = Math.hypot(v.x, v.z); v.x *= r * k; v.z *= r * k; v.y = Math.sign(v.y) * Math.pow(Math.abs(v.y), 0.8) * h / 2 - (v.y > 0 ? 0.1 * Math.exp(-d * d * 12) : 0); });
    return [paint(g, (v) => { const k = Math.abs(Math.cos(Math.atan2(v.z, v.x) * 5)); return mixc(C('#1f5a38'), C('#4f9a52'), k * 0.8 + v.y / h * 0.3); }, [0.42, 0.4, 7, 0.1]), stem(r * 0.13, h * 0.16, h * 0.4, '#d9c08a')];
  },
  watermelon({ r }) {
    return [paint(S(r, 160, 52), (v) => { const a = Math.atan2(v.z, v.x) + Math.sin(v.y / r * 11) * 0.09; const k = Math.cos(a * 9); return k > 0.35 ? C('#16452a') : mixc(C('#5cb34a'), C('#8ed462'), v.y / r * 0.5 + 0.4); }, [0.22, 0.06, 5, 0.15]), stem(r * 0.05, r * 0.14, r * 0.97, '#7a9a3a')];
  },
  kiwi({ r }) { return [paint(S(r, 20, 14).scale(0.9, 0.9, 1.05), (v) => mixc(C('#7a5a2c'), C('#a98548'), v.y / r * 0.5 + 0.5), [0.95, 0.9, 30, 0.35]), paint(S(r * 0.13, 8, 6).translate(0, 0, r * 1.02), flat('#4d3a1e'), [0.9, 0.5, 20, 0])]; },
  lemon({ r }) { const g = warp(S(r, 26, 20).rotateZ(Math.PI / 2), (v) => { const t = v.x / r, k = Math.abs(t); v.y *= 0.88; v.z *= 0.88; v.x += Math.sign(t) * r * 0.16 * k ** 8; });
    return [paint(g, (v) => mixc(C('#f2bd12'), C('#ffe34d'), v.y / r * 0.5 + 0.5), [0.34, 0.5, 24, 0.4]), paint(S(r * 0.1, 8, 6).translate(-r * 1.12, 0, 0), flat('#7fa03a'))]; },
  peach({ r }) { const g = warp(S(r, 32, 24), (v) => { const a = Math.atan2(v.x, v.z), d = Math.hypot(v.x, v.z) / r; const k = 1 - 0.13 * Math.exp(-a * a * 14) * d; v.x *= k; v.z *= k; if (v.y > 0) v.y -= r * 0.2 * Math.exp(-d * d * 10); });
    return [paint(g, (v) => mixc(C('#ffcf9a'), C('#f2607a'), 0.45 + v.y / r * 0.4 + Math.sin(v.x * 5 + 1) * 0.22), [0.8, 0.12, 22, 0.8]), stem(r * 0.05, r * 0.2, r * 0.76, '#6d4a26'), leaf(r * 0.75, r * 0.2, '#58a844', 1.15, 0.9, r * 0.85)]; },
  piman({ r }) { const g = warp(S(r, 40, 20), (v) => { const a = Math.atan2(v.z, v.x), k = 0.82 + 0.14 * Math.abs(Math.cos(a * 2)) - v.y / r * -0.1, d = Math.hypot(v.x, v.z) / r; v.x *= k; v.z *= k; if (v.y > 0) v.y -= r * 0.25 * Math.exp(-d * d * 8); });
    return [paint(g, (v) => mixc(C('#1f7a2c'), C('#4fb83e'), v.y / r * 0.5 + 0.45), [0.12, 0.1, 5, 0.35]), stem(r * 0.13, r * 0.42, r * 0.62, '#7cb04a')]; },
  onion({ r }) { const g = warp(S(r, 40, 24), (v) => { const t = v.y / r; v.y = t > 0.6 ? v.y + r * 0.35 * ((t - 0.6) / 0.4) ** 2 * 0.6 : v.y * 0.92; });
    const roots = Array.from({ length: 7 }, (_, i) => paint(new THREE.ConeGeometry(r * 0.03, r * 0.3, 4).rotateZ(1 + i * 0.2).rotateY(i).translate(0, -r * 0.9, 0), flat('#e8d5a8')));
    roots.push(paint(new THREE.ConeGeometry(r * 0.2, r * 0.55, 10).translate(0, r * 1.02, 0), flat('#c98a3c'), [0.4, 0.5, 9, 0.3]));
    return [paint(g, (v) => mixc(C('#c06d1f'), C('#eeb25a'), 0.5 + v.y / r * 0.25 + Math.cos(Math.atan2(v.z, v.x) * 15) * 0.16), [0.24, 0.2, 7, 0.45]), ...roots]; },
  meatball({ r }) { return [paint(S(r, 18, 14), (v) => mixc(C('#5a2411'), C('#a34a20'), v.y / r * 0.5 + 0.45), [0.2, 1, 8, 0.15]), ...[0, 1, 2, 3, 4].map((i) => paint(S(r * 0.09, 5, 4).scale(1.5, 0.6, 1).translate(Math.cos(i * 2.4) * r * 0.45, r * 0.88, Math.sin(i * 2.4) * r * 0.45), flat('#ffeec0'), [0.6, 0, 1, 0.2]))]; },
  wiener({ r, len }) { const L = len / 2, n = 18, p = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; p.push([Math.cos(a) * r * (Math.abs(Math.sin(a)) > 0.97 ? 0.9 : 1), Math.sign(Math.sin(a)) * (L - r) + Math.sin(a) * r]); }
    const cuts = [-1, 0, 1].map((i) => paint(new THREE.BoxGeometry(r * 1.1, r * 0.16, r * 0.2).rotateZ(0.5).translate(0, i * L * 0.42, r * 0.93), flat('#f2b98a'), [0.6, 0.5, 14, 0.2]));
    const cuts2 = cuts.map((g) => g.clone().rotateY(Math.PI / 2)), cuts3 = cuts.map((g) => g.clone().rotateY(-Math.PI / 2));
    return [paint(lathe(p, 18), (v) => mixc(C('#8e2413'), C('#d9572e'), 0.5 + v.x / r * 0.35), [0.14, 0.12, 7, 0.4]), ...cuts, ...cuts2, ...cuts3, ...[-1, 1].map((s) => paint(S(r * 0.25, 8, 6).translate(0, s * L * 0.98, 0), flat('#7a2413')))]; },
  karaage({ r }) { const g = warp(S(r, 34, 26), (v) => { const n = Math.sin(v.x * 11 + 1) * Math.sin(v.y * 13) * Math.sin(v.z * 12 + 2) * 0.16 + Math.sin(v.x * 23) * Math.sin(v.z * 25 + v.y * 21) * 0.07; v.multiplyScalar(0.95 + n); v.y *= 0.9; });
    return [paint(g, (v) => { const n = v.length() / r; return n > 0.98 ? C('#f3c06a') : mixc(C('#8a4310'), C('#d98a30'), (n - 0.72) * 4.2); }, [0.48, 1.6, 12, 0.15])]; },
  hamburg({ r, h }) { const g = warp(S(1, 34, 14), (v) => { const a = Math.atan2(v.z, v.x), k = r * (0.96 + Math.sin(a * 5 + 1) * 0.02); v.x *= k; v.z *= k; v.y = Math.sign(v.y) * Math.pow(Math.abs(v.y), 0.45) * h / 2; });
    const sauce = warp(S(1, 30, 6), (v) => { const a = Math.atan2(v.z, v.x), k = r * (0.7 + Math.sin(a * 4) * 0.1 + Math.sin(a * 7 + 1) * 0.06); v.x *= k; v.z *= k; v.y = h / 2 + v.y * 0.028; });
    return [paint(g, (v) => mixc(C('#532512'), C('#8f4a25'), 0.45 + v.y / h * 0.6), [0.55, 1.7, 9, 0.1]), paint(sauce, flat('#6d1c0c'), [0.08, 0.1, 5, 0.3])]; },
  bonemeat({ r, len }) { const L = len / 2, b = '#fff1d8', bone = [0.4, 0.2, 6, 0.4];
    const meat = warp(S(1, 44, 28), (v) => { v.x *= r; v.z *= r; v.y *= L * 0.66; const n = Math.sin(v.y * 9) * 0.025; v.x *= 1 + n; v.z *= 1 + n; });
    return [paint(meat, (v) => Math.abs(v.y) > L * 0.59 ? C('#e9a987') : mixc(C('#6d2a10'), C('#b9602a'), 0.5 + Math.sin(v.y * 9) * 0.3 + v.x / r * 0.2), [0.2, 0.9, 7, 0.25]), paint(new THREE.CylinderGeometry(r * 0.21, r * 0.21, len * 0.86, 14), flat(b), bone),
      ...[-1, 1].flatMap((s) => [-1, 1].map((q) => paint(S(r * 0.27, 14, 10).translate(q * r * 0.2, s * (L - r * 0.27), 0), flat(b), bone)))]; },
  chicken({ r, h }) { const skin = (v) => mixc(C('#8c3b0d'), C('#e08e33'), 0.42 + Math.sin(v.x * 3 + v.z * 2) * 0.2 + v.y / h * 0.35), sm = [0.16, 0.8, 9, 0.3], y = 0.02;
    const body = warp(S(1, 56, 34), (v) => { const f = v.z; v.x *= r * (0.66 - f * 0.08); v.z *= r * 0.8; v.y = v.y * h * 0.4 * (1 + f * 0.12) + (v.y > 0 ? h * 0.05 * Math.exp(-v.x * v.x * 6) : 0); });
    const leg = (s) => { const g = lathe([[0, -0.5], [0.12, -0.48], [0.29, -0.2], [0.3, 0.05], [0.16, 0.36], [0.09, 0.5], [0, 0.52]], 20).scale(r * 0.85, r * 0.85, r * 0.85).rotateX(1.25).rotateY(s * 0.42).translate(s * r * 0.5, -h * 0.02, r * 0.42); return paint(g, skin, sm); };
    const bone = (s) => paint(S(r * 0.1, 12, 8).scale(1.3, 1, 1).translate(s * r * 0.7, -h * 0.14 + 0.2, r * 0.86), flat('#fff1d8'));
    const wing = (s) => paint(S(1, 20, 14).scale(r * 0.13, h * 0.16, r * 0.34).rotateY(s * 0.3).translate(s * r * 0.66, 0, -r * 0.22), skin, sm);
    const plate = paint(lathe([[0, -h / 2], [r * 0.6, -h / 2], [r * 0.98, -h * 0.4], [r * 0.99, -h * 0.37], [r * 0.6, -h * 0.44], [0, -h * 0.44]], 48), (v) => Math.hypot(v.x, v.z) > r * 0.9 ? C('#3f79b8') : C('#fffaf0'), [0.1, 0, 1, 0.1]);
    const greens = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return paint(S(r * 0.16, 9, 6).scale(1.3, 0.45, 1).rotateY(-a).translate(Math.cos(a) * r * 0.76, -h * 0.36, Math.sin(a) * r * 0.76), flat(i % 2 ? '#63b53f' : '#8fd05a'), [0.5, 1.4, 10, 0.4]); });
    return [plate, ...greens, paint(body.translate(0, y, 0), skin, sm), leg(1), leg(-1), bone(1), bone(-1), wing(1), wing(-1)]; },
  ikura({ r, h }) { const eggs = Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, q = Math.sqrt(i / 14) * r * 0.76; return paint(S(r * 0.23, 8, 6).translate(Math.cos(a) * q, h * 0.34 + (1 - (q / r) ** 2) * h * 0.1, Math.sin(a) * q), (v) => mixc(C('#e8380f'), C('#ff8a2c'), (v.y - h * 0.3) / (h * 0.25)), [0.06, 0, 1, 0.9]); });
    return [paint(new THREE.CylinderGeometry(r * 0.96, r * 0.99, h * 0.8, 28, 1, true).translate(0, -h * 0.1, 0), flat('#173029'), [0.5, 0.9, 16, 0.05]), paint(new THREE.CylinderGeometry(r * 0.92, r * 0.92, h * 0.7, 20).translate(0, -h * 0.14, 0), flat('#fffaf0'), [0.6, 1.2, 14, 0.4]), ...eggs]; },
  maguro({ x, y, z }) { const sq = (e, sx, sy, sz, seg = 28) => warp(S(1, seg, 16), (v) => { v.set(Math.sign(v.x) * Math.abs(v.x) ** e * sx, Math.sign(v.y) * Math.abs(v.y) ** e * sy, Math.sign(v.z) * Math.abs(v.z) ** e * sz); });
    const neta = warp(sq(0.6, x * 0.5, y * 0.17, z * 0.5), (v) => { v.y += y * 0.31 - (v.x / x * 2) ** 2 * y * 0.17; });
    return [paint(sq(0.65, x * 0.43, y * 0.36, z * 0.42).translate(0, -y * 0.14, 0), flat('#fffaf0'), [0.6, 1.7, 15, 0.45]), paint(neta, (v) => Math.sin((v.x + v.z * 0.7) * 24) > 0.8 ? C('#f07a78') : mixc(C('#b0142a'), C('#e33a44'), 0.5 + v.z / z), [0.12, 0.12, 6, 0.65])]; },
  ebifry({ r, len }) { const L = len / 2; const body = warp(lathe([[0, -L * 0.98], [r * 0.6, -L * 0.93], [r * 0.95, -L * 0.6], [r, -L * 0.1], [r * 0.8, L * 0.4], [r * 0.42, L * 0.58], [0, L * 0.6]].flatMap((p, i, a) => i < a.length - 1 ? [0, 0.33, 0.66].map((t) => [p[0] + (a[i + 1][0] - p[0]) * t, p[1] + (a[i + 1][1] - p[1]) * t]) : [p]), 20), (v) => { const n = Math.sin(v.x * 40 + v.y * 9) * Math.sin(v.y * 34) * Math.sin(v.z * 38) * 0.14; v.x *= 1 + n; v.z *= 1 + n; });
    const tail = [-1, 0, 1].map((i) => paint(S(1, 12, 8).scale(r * 0.24, L * 0.22, r * 0.09).translate(0, L * 0.18, 0).rotateZ(i * 0.45).translate(0, L * 0.58, 0), (v) => mixc(C('#c42a12'), C('#ff7a45'), (v.y - L * 0.6) / (L * 0.35)), [0.2, 0.3, 8, 0.4]));
    return [paint(body, (v) => mixc(C('#b86a1a'), C('#f2bd62'), (Math.hypot(v.x, v.z) / r - 0.3) * 1.2 + Math.sin(v.y * 31 + v.x * 20) * 0.2), [0.7, 2.2, 16, 0.15]), ...tail]; },
  salmon({ x, y, z }) { const s = new THREE.Shape(), a = x / 2 - 0.05, b = z / 2 - 0.05; s.moveTo(-a, -b * 0.5); s.bezierCurveTo(-a * 0.6, -b * 1.2, a * 0.5, -b * 1.1, a, -b * 0.75); s.quadraticCurveTo(a * 1.02, b * 0.3, a * 0.85, b * 0.85); s.bezierCurveTo(a * 0.3, b * 1.05, -a * 0.6, b * 0.9, -a, b * 0.35); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: y - 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -(y - 0.1) / 2).rotateX(-Math.PI / 2);
    const lines = [-0.36, -0.12, 0.12, 0.36].flatMap((t) => [-1, 1].map((q) => paint(new THREE.BoxGeometry(0.022, 0.012, z * 0.36).rotateY(q * 0.55).translate(t * x, y / 2 + 0.002, q * z * 0.15), flat('#ffdcc0'), [0.4, 0, 1, 0.3])));
    const sear = [-1, 0, 1].map((i) => paint(new THREE.BoxGeometry(0.07, 0.012, z * 0.62).rotateY(0.5).translate(i * x * 0.24, y / 2 + 0.004, 0), flat('#8a4218'), [0.6, 1, 14, 0]));
    return [paint(g, (v) => v.z < -b * 0.72 ? C('#58616a') : mixc(C('#e8683a'), C('#ff9d6b'), 0.5 + v.y / y), [0.3, 0.7, 8, 0.45]), ...lines, ...sear]; },
  tai({ r, h }) { const y = h * 0.02, R = r * 0.84; const body = warp(S(1, 60, 30), (v) => { const t = v.x; const w = 0.5 * (1 - 0.25 * t) * (t < -0.55 ? 1 - (-0.55 - t) * 0.5 : 1); v.z = v.z * R * w - R * 0.04 * (1 - t * t); v.x *= R * 0.78; v.y = v.y * h * 0.36 + y; });
    const skin = (v) => { const s = Math.sin(v.x * 21) * Math.sin(v.z * 21); if (v.x < -R * 0.42) return mixc(C('#c2412f'), C('#f08a64'), v.y / h + 0.45); return mixc(C('#d9573f'), C('#ffc9a0'), 0.35 + v.z / R * 0.7 + s * 0.16); };
    const fin = (sx, sz, x, z, ry) => paint(S(1, 16, 8).scale(R * sx, h * 0.05, R * sz).rotateY(ry).translate(x * R, y + 0.02, z * R), (v) => Math.sin(v.x * 34 + v.z * 20) > 0.3 ? C('#a83222') : C('#e8694a'), [0.4, 0.5, 14, 0.4]);
    const eye = [paint(S(R * 0.085, 14, 10).scale(1, 0.6, 1).translate(-R * 0.55, y + h * 0.27, -R * 0.1), flat('#fffbe8'), [0.1, 0, 1, 0]), paint(S(R * 0.048, 10, 8).translate(-R * 0.55, y + h * 0.31, -R * 0.1), flat('#17131c'), [0.05, 0, 1, 0])];
    const cuts = [-1, 1].map((s) => paint(new THREE.BoxGeometry(R * 0.4, 0.02, R * 0.045).rotateY(s * 0.7).translate(R * 0.08, y + h * 0.355, -R * 0.02), flat('#fff0d8'), [0.7, 0.5, 14, 0.2]));
    const plate = paint(lathe([[0, -h / 2], [r * 0.6, -h / 2], [r * 0.98, -h * 0.2], [r * 0.99, -h * 0.14], [r * 0.7, -h * 0.34], [0, -h * 0.36]], 48), (v) => { const d = Math.hypot(v.x, v.z); return d > r * 0.86 ? C('#2f6aa8') : C('#fffaf0'); }, [0.1, 0, 1, 0.1]);
    const leaves = [0, 1, 2, 3].map((i) => paint(S(1, 14, 6).scale(R * 0.3, h * 0.05, R * 0.12).rotateY(i * 0.5 + 0.2).translate(R * (-0.1 + i * 0.16), -h * 0.27, R * 0.62), flat(i % 2 ? '#3f9a45' : '#5bb653'), LEAF));
    const lemonB = paint(S(R * 0.15, 18, 12).scale(1.25, 0.8, 1).translate(-R * 0.35, -h * 0.12, R * 0.68), flat('#ffdb3b'), [0.3, 0.5, 24, 0.4]);
    return [plate, ...leaves, lemonB, paint(body, skin, [0.34, 0.9, 13, 0.3]), fin(0.3, 0.13, 0.86, -0.17, 0.55), fin(0.3, 0.13, 0.86, 0.1, -0.55), fin(0.44, 0.12, 0.05, -0.5, 0.08), fin(0.18, 0.08, -0.1, 0.42, -0.5), fin(0.19, 0.08, -0.2, 0.08, -0.3), ...eye, ...cuts]; },
  stick({ r, len }) { const L = len / 2; const tube = warp(new THREE.BoxGeometry(r * 1.9, len * 0.8, r * 1.3, 10, 12, 6), (v) => { const t = Math.abs(v.y) / (L * 0.8), k = Math.sqrt(Math.max(0, 1 - (v.x / r) ** 2 * 0.8)); v.z *= k * (1 - t ** 4 * 0.85); });
    const cream = [0, 1, 2].map((i) => paint(S(r * (0.62 - i * 0.16), 14, 10).translate(0, L * (0.82 + i * 0.09), 0), flat('#ffc9a3'), [0.12, 0, 1, 0.6]));
    return [paint(tube, (v) => Math.abs(v.y) > L * 0.68 ? C('#ffd23d') : Math.abs(v.y - L * 0.15) < L * 0.17 ? C('#ffffff') : C('#ff4f8a'), [0.12, 0, 1, 0.2]), ...cream]; },
  can({ r, h }) { const H = h / 2, body = lathe([[0, -H], [r * 0.93, -H], [r, -H * 0.86], [r * 0.95, -H * 0.7], [r * 0.95, H * 0.7], [r, H * 0.86], [r * 0.95, H], [r * 0.86, H * 0.8], [0, H * 0.8]], 36);
    const gold = [0.16, 0, 1, 0.1], ear = (s) => paint(new THREE.ConeGeometry(r * 0.17, r * 0.3, 3).scale(1, 1, 0.25).rotateX(-Math.PI / 2).translate(s * r * 0.24, H * 0.84, -r * 0.3), flat('#2a2533'));
    return [paint(body, (v) => Math.abs(v.y) < H * 0.72 && Math.hypot(v.x, v.z) > r * 0.9 ? (Math.abs(v.y) < H * 0.3 ? C('#fff7ea') : C('#1fa3a0')) : C('#ffd45e'), gold), paint(S(r * 0.42, 20, 10).scale(1, 0.1, 0.85).translate(0, H * 0.84, 0), flat('#2a2533'), gold), ear(1), ear(-1), ...[-1, 1].map((s) => paint(S(r * 0.08, 8, 6).scale(1, 0.4, 1).translate(s * r * 0.16, H * 0.94, 0), flat('#ffe45c'), gold)),
      paint(new THREE.TorusGeometry(r * 0.2, r * 0.045, 8, 20).rotateX(Math.PI / 2).translate(0, H * 0.95, r * 0.55), flat('#fff0b0'), gold)]; },
};
export function foodGeometry(id) {
  const parts = make[id](ITEMS[id]).map((g) => { if (g.index) g = g.toNonIndexed(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color', 'aMat'].includes(k)) g.deleteAttribute(k); g.morphAttributes = {}; return g; });
  return mergeGeometries(parts);
}

// 1つの材質で全部の質感を描き分ける。凹凸・色むら・ふちの透け・接地の暗がりを足す
export function foodMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat;varying vec4 vMat;varying vec3 vOp;varying float vUp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vMat=aMat;vOp=position;vec3 wn=normal;
      #ifdef USE_INSTANCING
        wn=mat3(instanceMatrix)*wn;vOp+=vec3(float(gl_InstanceID%7)*3.1,0.,float(gl_InstanceID%5)*2.3);
      #endif
      vUp=normalize(wn).y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vMat;varying vec3 vOp;varying float vUp;
      float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float gH;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      gH=vn(vOp*vMat.z);float big=vn(vOp*2.3+4.);
      diffuseColor.rgb*=(.86+.28*big)*(1.+(gH-.5)*min(vMat.y,1.6)*.38);
      diffuseColor.rgb*=mix(.62,1.,smoothstep(-.95,.35,vUp));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMat.x+(gH-.5)*.14,.05,1.);')
      .replace('#include <normal_fragment_maps>', `
      { vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);float hx=dFdx(gH),hy=dFdy(gH);
        vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1)*faceDirection;
        vec3 g=sign(det)*(hx*r1+hy*r2)*vMat.y*.035;normal=normalize(abs(det)*normal-g); }`)
      .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);
      outgoingLight+=diffuseColor.rgb*fr*vMat.w*.75;
      #include <opaque_fragment>`);
  };
  return m;
}
