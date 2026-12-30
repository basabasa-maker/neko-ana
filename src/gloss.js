// 新しい食材の立体(v0.5〜)。面を細かく割り、へこみ・粒・つやを形そのもので作る。画像素材なし
// q = 細かさ(1=近く、0.4=遠く)。どの部品も「位置を返す関数」から作り、法線は関数の傾きから出す
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ITEMS } from './items.js';

const { sin, cos, abs, PI, sqrt, exp, max, min, pow, hypot, sign, floor } = Math, TAU = PI * 2;
const cl = (x) => max(0, min(1, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const col = (h) => new THREE.Color(h), mix = (a, b, t) => a.clone().lerp(b, cl(t));
const h3 = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - floor(s); };
const noise = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), L = (p, q, t) => p + (q - p) * t;
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), a), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c); };
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;

let Q = 1; const cut = (n, lo) => max(lo, Math.round(n * (Q >= 0.9 ? 1 : Q > 0.45 ? 0.75 : Q > 0.28 ? 0.5 : 0.34))); // 遠くの物は部品も粗くする
// 質感 [ざらつき, つやの膜, 細かい凹凸, 光の透け]
const WET = [0.3, 1, 0, 0.5], WAX = [0.34, 0.85, 0.05, 0.35], LEAF = [0.5, 0.35, 0.25, 0.5], MATTE = [0.7, 0, 0.3, 0.3];

function surf(nu, nv, pos, color, mat, o = {}) {
  const wrap = o.wrap ?? true, P = [], N = [], K = [], I = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(), E = 0.0015;
  const at = (t, u, v) => t.set(...pos(u, v));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv; at(a, u, v);
    const w = max(E * 3, min(1 - E * 3, v)), uu = wrap ? u : max(E, min(1 - E, u));
    at(b, uu + E, w).sub(at(d, uu - E, w)); at(c, uu, w + E).sub(at(d, uu, w - E)); n.crossVectors(c, b).normalize(); if (o.flip) n.negate();
    P.push(a.x, a.y, a.z); N.push(n.x, n.y, n.z); const k = color(u, v, a, n); K.push(k.r, k.g, k.b);
    if (i < nu && j < nv) { const s = j * (nu + 1) + i, r = s + nu + 1; o.flip ? I.push(s, s + 1, r, s + 1, r + 1, r) : I.push(s, r, s + 1, s + 1, r, r + 1); }
  }
  return geo(P, N, K, I, mat);
}
function geo(P, N, K, I, mat) { const g = new THREE.BufferGeometry(), n = P.length / 3, m = new Float32Array(n * 4); for (let i = 0; i < n; i++) m.set(mat, i * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aMat', new THREE.BufferAttribute(m, 4)); g.setIndex(I); return g; }
// 球を元にした形。f(方向x,y,z, u,v) が半径の倍率と色の素を返す
// 本体は粗くしても角が目立たないよう、角の数に下限を置く(小さい部品は ell が別に決める)
const ball = (nu, nv, f, color, mat) => dome(Math.max(nu, 14), Math.max(nv, 10), f, color, mat);
const dome = (nu, nv, f, color, mat) => surf(nu, nv, (u, v) => { const a = u * TAU, t = v * PI, s = sin(t); return f(cos(a) * s, cos(t), sin(a) * s, a, t); }, color, mat);
const ell = (r, x, y, z, sx, sy, sz, c, mat, nu = 14, nv = 10) => dome(cut(nu, 4), cut(nv, 3), (a, b, d) => [x + a * r * sx, y + b * r * sy, z + d * r * sz], () => c, mat);
// 点の列に沿った管。R(t) は太さ
const tube = (pts, R, nu, nv, color, mat) => { const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Q = new THREE.Vector3(), up = new THREE.Vector3(0.13, 0.2, 0.97).normalize();
  return surf(cut(nu, 4), cut(nv, 2), (u, v) => { const t = cl(v); cv.getPoint(t, Q); cv.getTangent(t, T); X.crossVectors(up, T).normalize(); Y.crossVectors(T, X); const r = R(t), a = -u * TAU; return [Q.x + (X.x * cos(a) + Y.x * sin(a)) * r, Q.y + (X.y * cos(a) + Y.y * sin(a)) * r, Q.z + (X.z * cos(a) + Y.z * sin(a)) * r]; }, color, mat, { flip: true }); };
// 反った葉。len 長さ、w 幅、rise 立ち上がり、drop 先の垂れ、cup 中央のくぼみ
const leaf = (len, w, o) => { const { a = 0, y = 0, r0 = 0, rise = 0.3, drop = 0.4, cup = 0.25, c1 = '#2f8a2c', c2 = '#7ccb4a', nu = 6, nv = 10, wavy = 0 } = o, A = col(c1), B = col(c2), ca = cos(a), sa = sin(a);
  const f = (side) => surf(cut(nu, 2), cut(nv, 3), (u, v) => { const t = v, s = u * 2 - 1, hw = w * pow(sin(PI * min(0.98, 0.1 + t * 0.88)), 0.75) * (1 - t * 0.25), x = r0 + len * t, h = y + len * (rise * t - drop * t * t) + abs(s) * hw * cup + sin(t * 14 + s) * wavy * len * 0.03 + side * 0.012 * len * (1 - s * s), z = s * hw; return [x * ca - z * sa, h, x * sa + z * ca]; },
    (u, v) => mix(A, B, 0.25 + v * 0.4 + (abs(u - 0.5) < 0.1 ? 0.35 : 0) - (side < 0 ? 0.3 : 0)), LEAF, { wrap: false, flip: side < 0 });
  return Q < 0.45 ? f(1) : mergeGeometries([f(1), f(-1)]); };
const turn = (g, f) => { f(g); return g; };

// 魚。体は x 方向、頭が -x、背が +y。半分の長さ X・高さ Y・厚み Z に収める
function fish(X, Y, Z, q, c) {
  const pr = (t) => t < 0.34 ? pow(sin(cl(t / 0.34) * PI / 2), 0.72) : 1 - 0.9 * pow((t - 0.34) / 0.66, 1.45), B = col(c.back), S = col(c.side), V = col(c.belly), Fc = col(c.fin), Ln = col(c.line), M = [0.16, 1, 0, 0.35], g = [];
  g.push(surf(floor(44 * q) + 4, floor(60 * q) + 6, (u, v) => { const a = u * TAU, k = pr(v); return [-X + v * X * 1.66, sin(a) * Y * 0.8 * k, cos(a) * Z * k]; }, (u, v, p) => { const s = sin(u * TAU), sc = noise(p.x / Y * 9, p.y / Y * 12, p.z / Y * 9); let k = mix(mix(V, S, ss(-0.55, 0.05, s)), B, ss(0.1, 0.62, s + (c.tuna ? 0 : (noise(p.x / Y * 4, 2, 1) - 0.5) * 0.5))); k = mix(k, V, (sc - 0.5) * 0.35); if (abs(s - 0.12) < 0.09 && v > 0.24) k = mix(k, Ln, 0.75); if (abs(v - 0.23 - 0.03 * (1 - s * s)) < 0.012 && s > -0.7 && s < 0.75) k = mix(k, B, 0.7); return k; }, M));
  const fin = (l, w, x, y, z, rz, ry = 0) => g.push(ell(1, 0, 0, 0, l, w, Z * 0.07, Fc, [0.3, 0.8, 0, 0.5], q > 0.4 ? 12 : 6, q > 0.4 ? 8 : 5).rotateZ(rz).rotateY(ry).translate(x, y, z));
  fin(X * 0.24, Y * 0.17, X * 0.76, Y * 0.42, 0, 1.05); fin(X * 0.24, Y * 0.17, X * 0.76, -Y * 0.42, 0, -1.05);
  fin(X * 0.2, Y * 0.2, -X * 0.12, Y * 0.78, 0, -0.35); fin(X * 0.12, Y * 0.16, X * 0.22, Y * 0.58, 0, 0.9); fin(X * 0.12, Y * 0.16, X * 0.2, -Y * 0.6, 0, -0.9);
  for (const s of [-1, 1]) { fin(X * 0.17, Y * 0.13, -X * 0.3, -Y * 0.12, s * Z * 0.93, -0.3, s * -0.35); const e = Y * 0.15, zz = s * Z * 0.68; g.push(ell(e, -X * 0.76, Y * 0.16, zz, 1, 1, 0.6, col('#ffffff'), M, 12, 9), ell(e * 0.66, -X * 0.77, Y * 0.16, zz + s * e * 0.36, 1, 1, 0.5, col('#0d0b14'), M, 10, 8)); }
  if (c.tuna && q > 0.3) for (let i = 0; i < 5; i++) for (const s of [-1, 1]) fin(X * 0.03, Y * 0.045, X * (0.32 + i * 0.075), s * Y * (0.5 - i * 0.07), 0, 0.8 * s);
  return g;
}

const make = {
  blueberry({ r }, q) {
    const A = col('#141c6e'), B = col('#3a55c8'), W = col('#8fa6ec');
    return [ball(floor(44 * q), floor(36 * q), (x, y, z, a, t) => { const k = 1 + 0.1 * exp(-pow((t - 0.42) / 0.09, 2)) * (0.7 + 0.3 * cos(a * 5)) - 0.2 * ss(0.4, 0.15, t); return [x * r * k, y * r * 0.92 * k, z * r * k]; }, (u, v, p) => mix(mix(A, B, 0.35 + v * 0.3), W, ss(0.45, 0.75, noise(p.x / r * 2.4, p.y / r * 2.4, p.z / r * 2.4)) * 0.55 * ss(0.12, 0.2, v)), [0.34, 0.8, 0, 0.4])];
  },
  mikan({ r }, q) {
    const g = [ball(floor(60 * q), floor(44 * q), (x, y, z, a) => { const d = hypot(x, z), n = noise(x * 13, y * 13, z * 13); return [x * r * (0.985 + n * 0.015), y * r * 0.88 - (y > 0 ? r * 0.13 * exp(-d * d * 16) * (1 + 0.3 * cos(a * 6)) : 0), z * r * (0.985 + n * 0.015)]; }, (u, v, p) => mix(mix(col('#f06a00'), col('#ff9408'), 0.4 + p.y / r * 0.4), col('#ffbe3c'), ss(0.62, 0.8, noise(p.x / r * 14, p.y / r * 14, p.z / r * 14)) * 0.5), [0.26, 0.95, 0, 0.55])];
    g.push(leaf(r * 0.85, r * 0.26, { a: 0.5, y: r * 0.78, r0: r * 0.05, rise: 0.5, drop: 0.5, cup: 0.3 }), leaf(r * 0.6, r * 0.2, { a: 3.4, y: r * 0.78, r0: r * 0.05, rise: 0.5, drop: 0.5, cup: 0.3 }), ell(r * 0.1, 0, r * 0.8, 0, 1, 0.8, 1, col('#5d8a2a'), LEAF, 8, 6)); return g;
  },
  lemon({ r }, q) {
    return [ball(floor(56 * q), floor(48 * q), (b, a, c) => { const k = abs(a), n = noise(a * 12, b * 12, c * 12) * 0.02; return [a * r * 1.02 + sign(a) * r * 0.17 * pow(k, 9), b * r * (0.86 + n), c * r * (0.86 + n)]; }, (u, v, p) => mix(mix(col('#f2b400'), col('#ffe01a'), 0.55 + p.y / r * 0.4), col('#b6c83a'), ss(0.95, 1.18, p.x / r) * 0.9), [0.24, 1, 0, 0.6])];
  },
  peach({ r }, q) {
    const g = [ball(floor(64 * q), floor(48 * q), (x, y, z, a) => { const c = cos((a - PI / 2) / 2), d = hypot(x, z), cr = exp(-pow((((a - PI / 2 + PI) % TAU + TAU) % TAU - PI) / 0.17, 2)); const k = 1 - 0.1 * cr * d; return [x * r * k, y * r * 0.96 - (y > 0 ? r * 0.22 * exp(-d * d * 12) : 0) - (y < 0 ? r * 0.05 * (1 - d) : 0), z * r * k]; }, (u, v, p) => mix(mix(col('#ffd08a'), col('#ff9a86'), ss(-0.7, 0.1, p.y / r)), col('#f0386a'), ss(0.38, 0.8, fbm(p.x / r * 1.4 + 3, p.y / r * 1.4, p.z / r * 1.4) + p.y / r * 0.22)), [0.42, 0.45, 0.05, 0.9])];
    g.push(tube([[0, r * 0.7, 0], [0, r * 0.88, 0], [r * 0.05, r * 1.0, 0]], () => r * 0.05, 7, 4, () => col('#6b4320'), MATTE), leaf(r * 0.9, r * 0.22, { a: 2.6, y: r * 0.8, r0: r * 0.03, rise: 0.45, drop: 0.45, cup: 0.35, nv: 12 }), leaf(r * 0.7, r * 0.2, { a: 0.1, y: r * 0.8, r0: r * 0.03, rise: 0.5, drop: 0.45, cup: 0.35 })); return g;
  },
  kiwi({ r }, q) { return [ball(floor(44 * q), floor(34 * q), (b, a, c) => [a * r * 1.06, b * r * 0.88, c * r * 0.88], (u, v, p) => mix(mix(col('#6e4a18'), col('#a87a30'), 0.5 + p.y / r * 0.4 + (noise(p.x / r * 5, p.y / r * 20, p.z / r * 20) - 0.5) * 0.7), col('#4d3312'), ss(0.95, 1.03, abs(p.x) / r)), [0.55, 0.4, 0.25, 0.6])]; },
  pineapple({ r, h }, q) {
    const H = h / 2, top = H * 0.32, N = 9, M = 7, lo = q < 0.5, g = [];
    const cell = (u, v) => { const a = u * N + v * M * 0.5, b = u * N - v * M * 0.5, f = (x) => abs((x % 1 + 1) % 1 - 0.5) * 2; return min(1 - pow(f(a), 4), 1 - pow(f(b), 4)); };
    g.push(surf(lo ? 27 : floor(108 * q), lo ? 16 : floor(72 * q), (u, v) => { const a = u * TAU, k = pow(sin(PI * (0.06 + v * 0.88)), 0.42) * (0.9 + 0.1 * cell(u, v)); return [cos(a) * r * 0.97 * k, -H + v * (top + H), sin(a) * r * 0.97 * k]; }, (u, v) => { const c = cell(u, v); return mix(mix(col('#9a5a08'), col('#f0a010'), ss(0.05, 0.6, c)), col('#ffd83c'), ss(0.7, 1, c) * 0.8); }, [0.28, 0.95, 0, 0.5], { flip: true }));
    g.push(ell(r * 0.5, 0, top - r * 0.05, 0, 1, 0.3, 1, col('#6a9a2a'), LEAF, 14, 6));
    for (let j = 0; j < 4; j++) for (let i = 0; i < (lo ? 4 : 7); i++) { const s = leaf(H * (0.62 - j * 0.02), r * 0.15, { rise: 0.12, drop: 0.32, cup: 0.5, c1: '#1f7a3a', c2: '#7cc45a', nu: 4, nv: lo ? 4 : 7 }); s.rotateZ(0.5 + j * 0.3).translate(r * 0.1, top - r * 0.04, 0).rotateY(i / (lo ? 4 : 7) * TAU + j * 0.5); g.push(s); } return g;
  },
  shiitake({ r, h }, q) {
    const cut = (x, z) => { let k = 0; for (let i = 0; i < 3; i++) { const a = i * PI / 3 + 0.3, d = abs(-sin(a) * x + cos(a) * z); k = max(k, ss(0.13, 0.05, d) * ss(0.78, 0.68, hypot(x, z))); } return k; };
    return [surf(floor(66 * q), floor(48 * q), (u, v) => { const a = u * TAU, t = v; const R = t < 0.75 ? sin(t / 0.75 * PI / 2) : 1 - (t - 0.75) / 0.25 * 0.72, y = t < 0.75 ? cos(t / 0.75 * PI / 2) : -0.16 * sin((t - 0.75) / 0.25 * PI) - 0.02, x = cos(a) * R, z = sin(a) * R; return [x * r, y * h * 0.52 - (t < 0.75 ? cut(x, z) * h * 0.09 : 0), z * r]; }, (u, v, p) => v > 0.78 ? col('#f0d8ae') : mix(mix(col('#6e3a18'), col('#a8682e'), 0.3 + noise(p.x / r * 4, 1, p.z / r * 4) * 0.7), col('#fff0d0'), cut(p.x / r, p.z / r)), [0.32, 0.85, 0, 0.35], { flip: false }),
      tube([[0, -h * 0.5, 0], [0, -h * 0.25, 0], [0, 0, 0]], (t) => r * (0.3 - 0.06 * t), 14, 4, () => col('#fbeccb'), [0.5, 0.4, 0, 0.5])];
  },
  piman({ r }, q) {
    return [ball(floor(68 * q), floor(44 * q), (x, y, z, a) => { const d = hypot(x, z), k = (0.86 + 0.13 * sqrt(abs(cos(a * 2))) * (0.6 + 0.4 * d)) * (1 + y * 0.1); return [x * r * k, y * r * 0.98 - (y > 0 ? r * 0.34 * exp(-d * d * 7) : 0), z * r * k]; }, (u, v, p, n) => mix(mix(col('#0f5c14'), col('#2f9e22'), 0.5 + n.y * 0.4), col('#8bd23c'), ss(0.15, 0.02, v) * 0.6), [0.2, 1, 0, 0.55]),
      tube([[0, r * 0.52, 0], [r * 0.03, r * 0.85, 0], [r * 0.15, r * 1.15, 0]], (t) => r * (0.17 - 0.08 * ss(0, 0.4, t)), 10, 7, () => col('#7fc043'), [0.35, 0.8, 0, 0.4])];
  },
  carrot({ r, len }, q) {
    const L = len / 2, g = [surf(floor(36 * q), floor(72 * q), (u, v) => { const a = u * TAU, k = pow(sin(PI * min(1, 0.03 + v * 0.62)), 0.8) * (v > 0.94 ? 1 - ss(0.94, 1, v) * 0.75 : 1) * (1 - 0.05 * pow(abs(sin(v * 31 + sin(a) * 0.9)), 14)); return [cos(a) * r * 1.02 * k, -L + v * L * 1.6, sin(a) * r * 1.02 * k]; }, (u, v) => mix(mix(col('#f05a00'), col('#ff8a1a'), 0.4 + noise(cos(u * TAU) * 2, v * 9, sin(u * TAU) * 2) * 0.6), col('#b83c00'), ss(0.86, 0.98, abs(sin(v * 31 + sin(u * TAU) * 0.9))) * 0.6), [0.28, 0.9, 0, 0.5], { flip: true })];
    for (let i = 0; i < 6; i++) { const s = leaf(L * (0.42 + (i % 2) * 0.06), r * 0.24, { rise: 0.05, drop: 0.3, cup: 0.5, c1: '#1f8a2a', c2: '#7fd04a', nu: 4, nv: 6 }); s.rotateZ(PI / 2 - 0.12 - (i % 3) * 0.2).translate(r * 0.08, L * 0.57, 0).rotateY(i * 1.05); g.push(s); } return g;
  },
  onion({ r }, q) {
    return [ball(floor(76 * q), floor(48 * q), (x, y, z, a, t) => { const k = 1 + 0.008 * cos(a * 26); const up = y > 0.7 ? pow((y - 0.7) / 0.3, 1.6) * 0.42 : 0; return [x * r * k * 1.02, y * r * 0.88 + up * r, z * r * k * 1.02]; }, (u, v, p) => { const a = u * TAU, l = noise(cos(a) * 10, v * 1.2, sin(a) * 10); return mix(mix(col('#b85a10'), col('#f0a03c'), 0.25 + l * 0.8), col('#ffe0a0'), ss(0.12, 0.0, v) * 0.6 + ss(0.72, 0.9, l) * 0.35); }, [0.24, 1, 0, 0.5])];
  },
  nasu({ r, len }, q) {
    const L = len / 2, g = [surf(floor(48 * q), floor(56 * q), (u, v) => { const a = u * TAU, k = v < 0.35 ? pow(sin(v / 0.35 * PI / 2), 0.6) : 1 - 0.45 * ss(0.35, 1, v); return [cos(a) * r * k, -L + v * L * 1.72, sin(a) * r * k]; }, (u, v) => mix(col('#2c0a52'), col('#5c1e9a'), 0.35 + v * 0.3), [0.16, 1, 0, 0.45], { flip: true })];
    g.push(surf(30, 10, (u, v) => { const a = u * TAU, k = 1 - ss(0, 1, v) * 0.75, d = (0.5 + 0.5 * cos(a * 5)) * (1 - v); return [cos(a) * r * 0.63 * k, L * (0.62 - d * 0.2 + v * 0.2), sin(a) * r * 0.63 * k]; }, (u, v) => mix(col('#3f8a24'), col('#8ac850'), v * 0.6), LEAF, { flip: true }), tube([[0, L * 0.78, 0], [0, L * 0.9, 0], [r * 0.08, L * 1.0, 0]], () => r * 0.15, 9, 4, () => col('#6fae3c'), LEAF)); return g;
  },
  pumpkin({ r, h }, q) {
    const o = { a: '#0f4a24', b: '#3f9a3a', c: '#c8dc6a' };
    return [ball(floor(110 * q), floor(44 * q), (x, y, z, a) => { const d = hypot(x, z), rib = pow(abs(cos(a * 5)), 0.55), k = 0.84 + 0.15 * rib; return [x * r * k, sign(y) * pow(abs(y), 0.85) * h * 0.47 - (y > 0 ? h * 0.14 * exp(-d * d * 9) : 0) - (1 - rib) * y * h * 0.03, z * r * k]; }, (u, v, p) => { const c = abs(cos(u * TAU * 5)), n = noise(p.x * 7, p.y * 7, p.z * 7); return mix(mix(col(o.a), col(o.b), ss(0.1, 0.9, c) * 0.9), col(o.c), ss(0.7, 0.82, n) * 0.5 + ss(0.25, 0.0, c) * 0.25); }, [0.26, 1, 0, 0.3]),
      tube([[0, h * 0.28, 0], [r * 0.02, h * 0.42, 0], [r * 0.12, h * 0.53, r * 0.04]], (t) => r * (0.13 - 0.05 * t), 10, 6, () => col('#d8b46a'), MATTE)];
  },
  meatball({ r }, q) {
    const g = [ball(floor(48 * q), floor(36 * q), (x, y, z) => { const k = 0.92 + fbm(x * 3.2, y * 3.2, z * 3.2) * 0.13; return [x * r * k, y * r * k, z * r * k]; }, (u, v, p) => mix(col('#6a1c04'), col('#c85414'), fbm(p.x / r * 2.6, p.y / r * 2.6, p.z / r * 2.6) * 1.3 - 0.1), [0.18, 1, 0, 0.35])];
    if (q > 0.3) for (let i = 0; i < 9; i++) { const y = 0.95 - i * 0.05, s = sqrt(1 - y * y), a = i * 2.4; g.push(ell(r * 0.075, cos(a) * s * r * 0.98, y * r * 0.98, sin(a) * s * r * 0.98, 1.5, 0.6, 0.9, col('#fff0c4'), [0.4, 0.4, 0, 0.3], 6, 4)); } return g;
  },
  wiener({ r, len }, q) {
    const L = len / 2, cut = (a, y) => { let k = 0; for (const c of [-0.45, 0, 0.45]) { const d = (y / L - c - 0.1 * sin(a * 2 + 0.6)) * L / r; k = max(k, exp(-pow(d / 0.17, 2))); } return k; };
    return [surf(floor(36 * q), floor(80 * q), (u, v) => { const a = u * TAU, t = v * 2 - 1, y = t * L * 0.97, e = max(0, (abs(y) - (L - r)) / r), k = sqrt(max(0.02, 1 - e * e)) * (1 - 0.11 * cut(a, y)); return [cos(a) * r * k, y, sin(a) * r * k]; }, (u, v, p) => mix(mix(col('#b02408'), col('#ec5a1e'), 0.45 + noise(p.x * 9, p.y * 5, p.z * 9) * 0.5), col('#ffc490'), cut(u * TAU, p.y) * 0.85), [0.18, 1, 0, 0.5], { flip: true })];
  },
  karaage({ r }, q) {
    return [ball(floor(64 * q), floor(48 * q), (x, y, z) => { const n = fbm(x * 2.6 + 4, y * 2.6, z * 2.6), m = noise(x * 9, y * 9, z * 9); const k = 0.72 + n * 0.42 + m * 0.07; return [x * r * k * 1.06, y * r * k * 0.95, z * r * k]; }, (u, v, p) => { const d = hypot(p.x, p.y, p.z) / r, m = noise(p.x / r * 8, p.y / r * 8, p.z / r * 8); return mix(mix(col('#a04a08'), col('#f09a28'), ss(0.82, 1.0, d) * 0.8 + m * 0.25), col('#ffd87a'), ss(0.62, 0.85, m) * 0.6); }, [0.34, 0.7, 0.12, 0.45])];
  },
  hamburg({ r, h }, q) {
    const edge = (a) => 0.74 + 0.1 * sin(a * 3 + 1) + 0.07 * sin(a * 5) + 0.04 * sin(a * 9 + 2);
    return [ball(floor(64 * q), floor(30 * q), (x, y, z) => { const n = fbm(x * 5, y * 5, z * 5); return [sign(x) * pow(abs(x), 0.9) * r * (0.92 + n * 0.09), sign(y) * pow(abs(y), 0.6) * h * 0.46 * (0.94 + n * 0.1), sign(z) * pow(abs(z), 0.9) * r * (0.92 + n * 0.09)]; }, (u, v, p) => mix(col('#4a1c08'), col('#a4531c'), fbm(p.x * 6, p.y * 6, p.z * 6) * 1.4 - 0.2), [0.35, 0.7, 0.2, 0.25]),
      surf(floor(60 * q), floor(16 * q), (u, v) => { const a = u * TAU, R = v * edge(a), dr = ss(0.8, 1, v) * ss(0.78, 0.92, edge(a)); return [cos(a) * R * r, h * (0.49 + 0.09 * sqrt(max(0, 1 - v * v))) - dr * h * 0.3, sin(a) * R * r]; }, () => col('#7c1a04'), [0.1, 1, 0, 0.5], { flip: false })];
  },
  chicken({ r, h }, q) {
    const skin = (u, v, p) => { const n = fbm(p.x * 2.6, p.y * 2.6, p.z * 2.6); return mix(mix(col('#b84a08'), col('#ffa030'), n * 1.5 - 0.25), col('#6e2404'), ss(0.55, 0.8, n + p.y / h * 0.3) * 0.5); }, M = [0.2, 1, 0.06, 0.45], g = [];
    g.push(surf(floor(52 * q) + 8, floor(12 * q) + 4, (u, v) => { const a = u * TAU; return [cos(a) * r * v, h * (-0.47 + 0.1 * v * v * v), sin(a) * r * v]; }, (u, v) => v > 0.93 ? col('#e8b030') : v > 0.84 ? col('#1f5fb0') : col('#ffffff'), [0.15, 1, 0, 0.1]));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.push(leaf(r * 0.34, r * 0.16, { a, y: -h * 0.4, r0: r * 0.55, rise: 0.4, drop: 0.35, cup: 0.3, c1: '#2f9a2c', c2: '#a8e05a', wavy: 2.4, nu: 5, nv: 6 })); }
    g.push(ball(floor(64 * q), floor(48 * q), (x, y, z) => { const br = exp(-x * x * 9) * ss(-0.2, 0.7, y) * 0.1; return [x * r * (0.62 - z * 0.08), y * h * 0.4 * (1 + z * 0.1) + br * h * (z > -0.5 ? 1 : 0), z * r * 0.74 - r * 0.05]; }, skin, M));
    for (const s of [-1, 1]) { g.push(tube([[s * r * 0.36, -h * 0.02, -r * 0.05], [s * r * 0.58, h * 0.1, r * 0.2], [s * r * 0.44, h * 0.02, r * 0.56], [s * r * 0.3, -h * 0.02, r * 0.78]], (t) => r * (0.2 + 0.09 * sin(t * PI * 0.9) - 0.13 * ss(0.5, 1, t)), 18, 16, skin, M));
      g.push(tube([[s * r * 0.31, -h * 0.02, r * 0.74], [s * r * 0.25, -h * 0.04, r * 0.92]], () => r * 0.055, 9, 3, () => col('#fff6e0'), [0.35, 0.7, 0, 0.3]), ell(r * 0.085, s * r * 0.245, -h * 0.04, r * 0.93, 1, 1, 1, col('#fff6e0'), [0.35, 0.7, 0, 0.3], 10, 8));
      g.push(tube([[s * r * 0.5, h * 0.08, -r * 0.4], [s * r * 0.72, 0, -r * 0.18], [s * r * 0.62, -h * 0.05, r * 0.04]], (t) => r * (0.12 - 0.05 * t), 12, 8, skin, M)); }
    return g;
  },
  ikura({ r, h }, q) {
    const g = [surf(floor(40 * q), 4, (u, v) => { const a = u * TAU; return [cos(a) * r * 0.98, -h * 0.5 + v * h * 0.78, sin(a) * r * 0.98]; }, (u, v, p) => mix(col('#06140f'), col('#1c3a2a'), noise(p.x * 16, p.y * 16, p.z * 16)), [0.42, 0.6, 0.3, 0.1], { flip: true }), surf(16, 2, (u, v) => { const a = u * TAU; return [cos(a) * r * 0.97 * v, h * 0.2, sin(a) * r * 0.97 * v]; }, () => col('#fff6e2'), MATTE)];
    const N = q > 0.5 ? 26 : q > 0.3 ? 14 : 8, e = N > 20 ? 0.19 : N > 10 ? 0.25 : 0.34; for (let i = 0; i < N; i++) { const a = i * 2.39996, k = sqrt((i + 0.4) / N) * 0.82; g.push(ell(r * e, cos(a) * k * r, h * (0.33 + 0.13 * (1 - k * k)), sin(a) * k * r, 1, 1, 1, mix(col('#ff3a00'), col('#ff7a10'), h3(i, 1, 1)), [0.08, 1, 0, 1.1], q > 0.5 ? 9 : 6, q > 0.5 ? 7 : 4)); } return g;
  },
  ebifry({ r, len }, q) {
    const L = len / 2, g = [surf(floor(44 * q), floor(96 * q), (u, v) => { const a = u * TAU, x = cos(a), z = sin(a), k = pow(sin(PI * min(1, 0.04 + v * 0.8)), 0.42) * (1 - 0.42 * ss(0.55, 1, v)), n = noise(x * 5, v * 34, z * 5) * 0.16 + noise(x * 10, v * 70, z * 10) * 0.1; return [x * r * k * (0.84 + n), -L + v * L * 1.6, z * r * k * (0.84 + n)]; }, (u, v, p) => { const n = noise(p.x * 26, p.y * 26, p.z * 26), m = noise(p.x * 9, p.y * 9, p.z * 9); return mix(mix(col('#c86a08'), col('#ffb43c'), 0.2 + n * 0.8), col('#ffe08a'), ss(0.6, 0.9, m) * 0.5); }, [0.5, 0.3, 0.3, 0.5], { flip: true })];
    for (const i of [-1, 0, 1]) { const s = ball(12, 10, (x, y, z) => [x * r * 0.27 * (1 + y * 0.4), y * L * 0.24, z * r * 0.12], (u, v) => mix(col('#ff6a2a'), col('#d01c08'), ss(0.7, 0.2, v)), WET); s.translate(0, L * 0.2, 0).rotateZ(i * 0.42).translate(0, L * 0.56, 0); g.push(s); } return g;
  },
  salmon({ x, y, z }, q) {
    const X = x / 2, Z = z / 2, sq = (t, e) => sign(t) * pow(abs(t), e);
    return [ball(floor(72 * q), floor(80 * q), (b, a, c) => { const px = sq(a, 0.5) * X, taper = 1 - 0.22 * (px / X * 0.5 + 0.5); return [px, sq(b, 0.55) * y * 0.48 * (1 - 0.12 * (px / X)), sq(c, 0.55) * Z * taper + 0.05 * Z * cos(px / X * 2)]; }, (u, v, p, n) => { const e = p.z / Z; if (e < -0.66) return mix(col('#3c4650'), col('#aab8c0'), ss(0.55, 0.75, noise(p.x * 14, p.y * 14, 3)) * 0.8); const w = (p.x + abs(p.z - 0.05) * 0.85) / 0.17, l = abs(w - Math.round(w)); const s = ss(0.2, 0.03, l) * ss(0.1, 0.5, abs(n.y)), gr = ss(0.8, 0.95, abs(sin(p.x * 7.5 + p.z * 5))) * ss(0.4, 0.8, n.y); return mix(mix(mix(col('#f04a14'), col('#ff8a4a'), 0.4 + fbm(p.x * 4, 1, p.z * 4) * 0.6), col('#ffd2b0'), s * 0.75), col('#7a2c08'), gr * 0.65); }, [0.26, 0.95, 0.05, 0.55])];
  },
  aji({ x, y, z }, q) { return fish(x / 2, y / 2, z / 2, q, { back: '#1c4f7c', side: '#9fd0e4', belly: '#ffffff', fin: '#e8b83c', line: '#ffd84a' }); },
  honmaguro({ r, len }, q) { return fish(len / 2, r * 1.02, r * 0.86, q, { back: '#0c2450', side: '#4c86c4', belly: '#f4f8ff', fin: '#ffd21e', line: '#8fc0ec', tuna: true }).map((g) => g.rotateZ(-PI / 2)); },
  tai({ r, h }, q) {
    const g = [surf(floor(56 * q) + 8, floor(12 * q) + 4, (u, v) => { const a = u * TAU; return [cos(a) * r * v, h * (-0.46 + 0.3 * v * v * v), sin(a) * r * v]; }, (u, v) => v > 0.94 ? col('#e8b030') : v > 0.84 ? col('#1f5fb0') : col('#ffffff'), [0.15, 1, 0, 0.1])];
    for (const f of fish(r * 0.82, r * 0.42, h * 0.3, q, { back: '#d8341c', side: '#ff7a52', belly: '#ffd8b4', fin: '#e8482c', line: '#ffb08a' })) g.push(f.rotateX(-PI / 2).rotateY(0.2).translate(0, h * 0.08, 0));
    for (let i = 0; i < 4; i++) g.push(leaf(r * 0.4, r * 0.13, { a: 1.2 + i * 0.32, y: -h * 0.24, r0: r * 0.42, rise: 0.3, drop: 0.2, cup: 0.3, nu: 4, nv: 6 })); g.push(ell(r * 0.13, -r * 0.5, -h * 0.1, r * 0.55, 1.2, 0.9, 0.9, col('#ffdc1e'), WET, 14, 10)); return g;
  },
  tako({ r }, q) {
    const sk = (u, v, p) => mix(mix(col('#d01c10'), col('#ff5a34'), 0.35 + p.y / r * 0.5), col('#ff9a70'), ss(0.68, 0.8, noise(p.x / r * 6, p.y / r * 6, p.z / r * 6)) * 0.6), g = [];
    g.push(ball(floor(60 * q), floor(48 * q), (x, y, z) => [x * r * 0.6 * (1 + 0.1 * y), y * r * 0.62 + r * 0.34, z * r * 0.58 * (1 + 0.1 * y)], sk, [0.2, 1, 0, 0.6]));
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, c = cos(a), s = sin(a), P = (R, y, w) => [(c * R - s * w) * r, y * r, (s * R + c * w) * r]; g.push(tube([P(0.3, -0.15, 0), P(0.6, -0.55, 0), P(0.84, -0.78, 0.06), P(0.93, -0.62, 0.18), P(0.82, -0.52, 0.24)], (t) => r * (0.19 - 0.13 * t), q > 0.4 ? 14 : 8, floor(22 * q) + 6, sk, [0.2, 1, 0, 0.6]));
      if (q > 0.5) for (let k = 0; k < 4; k++) g.push(ell(r * (0.06 - k * 0.008), (c * (0.88 - k * 0.0) - s * (0.05 + k * 0.05)) * r * (1.02 - k * 0.01), (-0.74 + k * 0.07) * r, (s * 0.88 + c * (0.05 + k * 0.05)) * r * 1.02, 1, 0.8, 1, col('#ffd8c4'), WET, 8, 6)); }
    for (const s of [-1, 1]) g.push(ell(r * 0.15, s * r * 0.24, r * 0.32, r * 0.5, 1, 1.15, 0.6, col('#ffffff'), WET, 14, 10), ell(r * 0.095, s * r * 0.23, r * 0.31, r * 0.58, 1, 1.2, 0.5, col('#140f1e'), WET, 12, 9), ell(r * 0.032, s * r * 0.2, r * 0.38, r * 0.62, 1, 1, 0.6, col('#ffffff'), WET, 6, 5));
    g.push(tube([[0, r * 0.12, r * 0.5], [0, r * 0.1, r * 0.66]], (t) => r * (0.11 - t * 0.01), 12, 3, () => col('#ff7a50'), WET)); return g;
  },
  stick({ r, len }, q) {
    const L = len / 2; return [surf(24, 26, (u, v) => { const a = u * TAU, t = abs(v * 2 - 1), f = 1 - 0.8 * ss(0.78, 1, t); return [cos(a) * r * (0.95 + 0.1 * ss(0.8, 1, t)), (v * 2 - 1) * L * 0.8, sin(a) * r * 0.75 * f]; }, (u, v) => v > 0.9 || v < 0.1 ? col('#ffc81e') : v > 0.42 && v < 0.72 ? col('#ffffff') : col('#ff2e78'), [0.16, 1, 0, 0.3], { flip: true }), ...[0, 1, 2].map((i) => ell(r * (0.6 - i * 0.15), 0, L * (0.82 + i * 0.09), 0, 1, 0.8, 1, col('#ffb68a'), WET, 12, 8))];
  },
  can({ r, h }, q) {
    const H = h / 2, G = [0.12, 1, 0, 0.3]; return [surf(40, 24, (u, v) => { const a = u * TAU, y = -H + v * h, e = v < 0.08 || v > 0.92 ? 1 : 0.95; return [cos(a) * r * e, y, sin(a) * r * e]; }, (u, v) => v < 0.12 || v > 0.88 ? col('#ffd040') : v > 0.32 && v < 0.68 ? col('#ffffff') : col('#00a09a'), G, { flip: true }), surf(40, 8, (u, v) => { const a = u * TAU; return [cos(a) * r * 0.97 * v, H * 0.86, sin(a) * r * 0.97 * v]; }, () => col('#ffcf3c'), G),
      ell(r * 0.42, 0, H * 0.9, 0, 1, 0.12, 0.86, col('#2a2533'), G, 18, 8), ...[-1, 1].flatMap((s) => [leaf(r * 0.3, r * 0.14, { a: -PI / 2 + s * 0.6, y: H * 0.92, r0: r * 0.3, rise: 0.02, drop: 0, cup: 0, c1: '#2a2533', c2: '#2a2533', nu: 3, nv: 4 }), ell(r * 0.08, s * r * 0.16, H * 0.98, 0, 1, 0.5, 1.2, col('#ffe45c'), G, 8, 6)])];
  },
  strawberry({ r }, q) {
    // 肩が張って先がとがる。種の位置がくぼみ、まわりがふくらむ
    const prof = (t) => pow(sin(min(PI, t * PI * 0.98 + 0.02)), 0.62) * (1.04 - 0.46 * t * t), rows = 9, seeds = [];
    for (let j = 0; j < rows; j++) { const t = 0.13 + j / rows * 0.8, n = max(4, Math.round(13 * prof(t))); for (let i = 0; i < n; i++) seeds.push([t, (i + (j % 2) * 0.5) / n * TAU, n]); }
    const dip = (t, a) => { let k = 0; for (const [st, sa] of seeds) { const dt = (t - st) * 2.05; if (abs(dt) > 0.2) continue; let da = (a - sa) % TAU; if (da > PI) da -= TAU; if (da < -PI) da += TAU; da *= prof(st); const e = dt * dt + da * da; if (e < 0.05) k = max(k, exp(-e / 0.0075)); } return k; };
    const base = (t, a, d) => { const R = prof(t) * r * 0.9 * (1 - (q >= 1 ? 0.085 : q > 0.5 ? 0.045 : 0) * d) * (1 + 0.025 * sin(a * 3 + 1)); return [cos(a) * R, r * (0.86 - t * 1.86) - (t < 0.12 ? (0.12 - t) * r * 1.6 : 0), sin(a) * R]; };
    const A = col('#c00a1a'), B = col('#ff1a2e'), W = col('#ff7a50'), g = [surf(floor(84 * q), floor(56 * q), (u, v) => { const a = u * TAU; return base(v, a, dip(v, a)); }, (u, v, p) => { const d = dip(v, u * TAU); return mix(mix(B, W, ss(0.14, 0.0, v) * 0.8), A, d * (q >= 1 ? 0.75 : q > 0.5 ? 0.4 : 0) + ss(0.75, 1, v) * 0.25); }, [0.26, 1, 0.04, 0.55])];
    if (q > 0.3) for (const [t, a] of seeds) { const p = base(t, a, 0.62), s = ell(r * 0.05, 0, 0, 0, 0.62, 1.25, 0.5, col('#ffd257'), [0.35, 0.6, 0, 0.2], q > 0.7 ? 6 : 4, q > 0.7 ? 5 : 3); s.rotateX(ss(0.3, 1, t) * 0.7 - 0.1).rotateY(PI / 2 - a).translate(...p); g.push(s); }
    for (let i = 0; i < 8; i++) g.push(leaf(r * (0.66 + (i % 3) * 0.07), r * 0.17, { a: i / 8 * TAU + (i % 2) * 0.12, y: r * 0.78, r0: r * 0.04, rise: 0.42, drop: 0.62 + (i % 2) * 0.12, cup: 0.35 }));
    g.push(tube([[0, r * 0.72, 0], [r * 0.03, r * 0.98, 0], [r * 0.14, r * 1.18, r * 0.05]], (t) => r * (0.075 - t * 0.02), 8, 5, () => col('#6fae3c'), LEAF));
    return g.map((x) => x.rotateX(-0.95).rotateY(0.25));
  },
  tomato({ r }, q) {
    const A = col('#e0160c'), B = col('#ff3414'), Y = col('#ff8a2c');
    const g = [ball(floor(64 * q), floor(44 * q), (x, y, z, a) => { const k = 1 + 0.02 * cos(a * 5) * (1 - y * y), d = hypot(x, z); return [x * r * k * 1.02, y * r * 0.9 - (y > 0 ? r * 0.17 * exp(-d * d * 14) : 0), z * r * k * 1.02]; }, (u, v, p, n) => mix(mix(A, B, 0.55 + n.y * 0.4), Y, ss(0.17, 0.02, v) * 0.6), [0.2, 1, 0, 0.6])];
    for (let i = 0; i < 6; i++) g.push(leaf(r * (0.72 + (i % 2) * 0.1), r * 0.12, { a: i / 6 * TAU, y: r * 0.76, r0: r * 0.03, rise: 0.4, drop: 0.55, cup: 0.4, c1: '#2c7d22', c2: '#6dbd3e', wavy: 1 }));
    g.push(tube([[0, r * 0.7, 0], [r * 0.02, r * 0.95, 0], [r * 0.16, r * 1.2, 0]], (t) => r * 0.065 * (1 + t * 0.3), 8, 5, () => col('#4f9a30'), LEAF));
    return g;
  },
  apple({ r }, q) {
    const A = col('#d00a1c'), B = col('#f81e2c'), Y = col('#ffc850');
    const g = [ball(floor(72 * q), floor(52 * q), (x, y, z, a) => { const d = hypot(x, z), k = (0.99 + 0.05 * y) * (1 + 0.028 * cos(a * 5) * ss(-0.1, -1, y)); return [x * r * k, y * r * 0.94 - (y > 0 ? r * 0.36 * exp(-d * d * 11) : -r * 0.16 * exp(-d * d * 12)), z * r * k]; },
      (u, v, p, n) => { const a = u * TAU, st = noise(cos(a) * 9, v * 1.6, sin(a) * 9), sp = noise(p.x / r * 17, p.y / r * 17, p.z / r * 17); return mix(mix(mix(A, B, 0.5 + st * 0.45), Y, ss(0.26, 0.06, v + st * 0.12) * 0.85 + ss(0.66, 0.85, st) * 0.12), col('#ffd9a0'), ss(0.88, 0.95, sp) * 0.3); }, [0.22, 1, 0, 0.4])];
    g.push(tube([[0, r * 0.52, 0], [r * 0.03, r * 0.85, 0], [r * 0.15, r * 1.16, r * 0.03]], (t) => r * (0.045 + t * t * 0.03), 8, 6, () => col('#6b4320'), MATTE));
    g.push(leaf(r * 0.72, r * 0.2, { a: 0.6, y: r * 0.84, r0: r * 0.04, rise: 0.65, drop: 0.5, cup: 0.3, nv: 12 })); return g;
  },
  corn({ r, len }, q) { // 長さは y 方向
    const L = len / 2, R = 14, C = 21, y0 = -L * 0.62, y1 = L * 0.97, shape = (t) => pow(max(0, 1 - pow(t, 5)), 0.5) * (1 - 0.2 * t) * (0.88 + 0.12 * ss(0, 0.15, t));
    const cell = (u, t) => { const j = t * C, a = u * R + (floor(j) % 2) * 0.0, fx = abs((a % 1 + 1) % 1 - 0.5) * 2, fy = abs(j % 1 - 0.5) * 2; return sqrt(max(0, 1 - pow(fx, 3.2))) * sqrt(max(0, 1 - pow(fy, 3.2))); };
    const D = col('#e08a00'), M = col('#ffc814'), H = col('#ffec6a');
    const g = [surf(q > 0.7 ? R * 6 : q > 0.5 ? R * 4 : q > 0.28 ? R * 2 : R, q > 0.7 ? C * 5 : q > 0.5 ? C * 3 : q > 0.28 ? C : 9, (u, v) => { const a = u * TAU, rr = r * 0.9 * shape(v) * (0.87 + 0.13 * cell(u, v)); return [cos(a) * rr, y1 + (y0 - y1) * (1 - v), sin(a) * rr].map((x) => x); }, (u, v) => { const c = cell(u, v), id = h3(floor(u * R), floor(v * C), 1); return q > 0.5 ? mix(D, mix(M, H, id * 0.8), ss(0.05, 0.75, c)) : mix(M, H, id * 0.5); }, [0.24, 1, 0, 0.6], { flip: true })];
    const base = y0;
    for (let i = 0; i < 5; i++) { const s = leaf(L * (0.95 + (i % 2) * 0.22), r * 0.5, { rise: -0.02, drop: 0.3, cup: 0.42, c1: '#5fa82e', c2: '#c4e878', nu: 8, nv: 14, wavy: 0.7 }); // 皮。芯に沿わせて外へ反らす
      s.rotateZ(PI / 2 - 0.06 - (i % 2) * 0.1).translate(r * 0.7, base - L * 0.2, 0).rotateY(i / 5 * TAU); g.push(s); }
    g.push(surf(16, 8, (u, v) => { const a = u * TAU, rr = r * (0.28 + 0.52 * pow(sin(v * PI / 2), 0.7)); return [cos(a) * rr, -L * 0.98 + v * L * 0.42, sin(a) * rr]; }, (u, v) => mix(col('#a9d65c'), col('#6cb038'), v), LEAF, { flip: true })); return g;
  },
  maguro({ x, y, z }, q) {
    const g = [], X = x / 2, Z = z / 2, sq = (t, e) => sign(t) * pow(abs(t), e);
    // シャリ。芯の上に米粒を並べる
    g.push(ball(floor(24 * q) + 4, floor(16 * q) + 2, (a, b, c) => [sq(a, 0.62) * X * 0.8, sq(b, 0.7) * y * 0.27 - y * 0.2, sq(c, 0.62) * Z * 0.78], () => col('#f3ead6'), [0.5, 0.2, 0.1, 0.5]));
    const N = q > 0.7 ? 150 : q > 0.5 ? 80 : q > 0.28 ? 30 : 0, gr = q > 0.7 ? 1 : q > 0.5 ? 1.3 : 1.9; for (let i = 0; i < N; i++) { const b = 0.75 - i / N * 1.6, s = sqrt(max(0, 1 - b * b)), a = i * 2.39996, cx = cos(a) * s, cz = sin(a) * s; const e = ell(y * 0.075 * gr, 0, 0, 0, 1, 1, 2.1, mix(col('#fffdf6'), col('#f4ead2'), h3(i, 2, 3)), [0.32, 0.6, 0, 0.6], 7, 5); e.rotateX((h3(i, 1, 1) - 0.5) * 1.2).rotateY(h3(i, 5, 1) * PI).translate(sq(cx, 0.62) * X * 0.82, sq(b, 0.7) * y * 0.27 - y * 0.2, sq(cz, 0.62) * Z * 0.8); g.push(e); }
    // ネタ。両端が垂れ、白い筋が斜めに入る
    const A = col('#a80418'), B = col('#dc1228'), W = col('#ff9c90'), bend = (px, pz) => y * 0.3 - pow(abs(px / X), 2.4) * y * 0.3 - pow(abs(pz / Z), 3) * y * 0.09;
    g.push(ball(floor(72 * q), floor(120 * q), (b, a, c) => { const px = sq(a, 0.5) * X, pz = sq(c, 0.55) * Z * (1 + 0.05 * sin(px * 5)); return [px, sq(b, 0.75) * y * 0.13 + bend(px, pz) , pz]; },
      (u, v, p, n) => { const w = (p.x + p.z * 0.3 + p.z * p.z * 0.5) / 0.15, l = abs(w - Math.round(w)); return mix(mix(A, B, 0.45 + n.y * 0.4 + fbm(p.x * 5, 1, p.z * 5) * 0.25), W, ss(0.2, 0.02, l) * 0.6 * ss(-0.2, 0.3, n.y)); }, [0.2, 1, 0, 0.6])); return g;
  },
  bonemeat({ r, len }, q) {
    const L = len / 2, g = [], dk = col('#5e1a05'), md = col('#c04a10'), lt = col('#ff9c38'), fat = col('#ffd9a8');
    g.push(ball(floor(84 * q), floor(64 * q), (a, b, c) => { const n = fbm(a * 3 + 5, b * 3.4, c * 3), k = 0.9 + n * 0.17, s = 1 - 0.16 * ss(0.2, 1, b); return [a * r * k * s, sign(b) * pow(abs(b), 0.9) * L * 0.62, c * r * k * s]; },
      (u, v, p) => { const n = fbm(p.x * 5, p.y * 5, p.z * 5), e = abs(p.y) / (L * 0.62), bar = ss(0.72, 0.96, abs(sin(p.y * 4.6 + p.x * 1.1))); return mix(mix(mix(md, lt, (n - 0.3) * 2), dk, bar * 0.55 + ss(0.68, 0.85, n) * 0.25), fat, ss(0.93, 0.985, e) * 0.8); }, [0.27, 1, 0.12, 0.35]));
    const bc = (u, v, p) => mix(col('#fffaf0'), col('#f0d2a4'), ss(L * 0.7, L * 0.56, abs(p.y)));
    for (const s of [-1, 1]) { g.push(tube([[0, s * L * 0.4, 0], [0, s * L * 0.7, 0], [0, s * L * 0.92, 0]], (t) => r * (0.2 + 0.07 * t * t), 16, 8, bc, [0.35, 0.7, 0, 0.4]));
      for (const k of [-1, 1]) g.push(ball(cut(18, 5), cut(14, 4), (a, b, c) => [a * r * 0.27 + k * r * 0.2, b * r * 0.28 + s * (L - r * 0.28), c * r * 0.27], bc, [0.35, 0.7, 0, 0.4])); }
    return g;
  },
  watermelon({ r }, q) {
    const D = col('#0b3a1a'), D2 = col('#14572a'), G = col('#5fb93c'), G2 = col('#a5e060');
    const g = [ball(floor(200 * min(1, q * 1.4)), floor(90 * q), (x, y, z) => [x * r, y * r * 0.97 - (y > 0.9 ? (y - 0.9) * r * 0.7 : 0), z * r], (u, v, p) => { const a = u * TAU, X = p.x / r, Y = p.y / r, Z = p.z / r, w = (fbm(X * 4 + 9, Y * 6, Z * 4) - 0.5) * 1.5 + (noise(X * 16, Y * 16, Z * 16) - 0.5) * 0.5, k = cos(a * 10 + w * 2.2), e = ss(0.28, 0.42, k); return mix(mix(G, G2, 0.35 + Y * 0.3 + noise(X * 11, Y * 11, Z * 11) * 0.4 - ss(-0.2, -0.9, k) * 0.15), mix(D, D2, noise(X * 9, Y * 9, Z * 9)), e); }, [0.24, 1, 0, 0.25])];
    g.push(tube([[0, r * 0.88, 0], [r * 0.02, r * 1.02, 0], [r * 0.13, r * 1.08, r * 0.05], [r * 0.2, r * 1.03, r * 0.13]], (t) => r * (0.045 - t * 0.02), 9, 12, () => col('#8aa53e'), MATTE)); return g;
  },
  // 体は x 方向。頭が -x
  whale({ x, y, z }, q) {
    const L = x / 2, H = y / 2, Wd = z / 2, back = col('#1d5fae'), top = col('#3f97e0'), bel = col('#ffffff'), gr = col('#c3d3e6'), g = [];
    const girth = (t) => t < 0.42 ? pow(sin(cl(t / 0.42) * PI / 2), 0.55) : 1 - 0.86 * pow((t - 0.42) / 0.58, 1.35); // t=0 頭 1 尾の付け根
    const lift = (t) => H * 0.62 * pow(max(0, (t - 0.45) / 0.55), 2);
    const line = (t) => 0.12 - 0.5 * t + 0.1 * ss(0.3, 0, t);
    g.push(surf(floor(120 * q), floor(120 * q), (u, v) => { const a = u * TAU, R = girth(v), s = sin(a), up = s > 0 ? 0.86 : 0.8, pl = s < line(v) - 0.05 && v < 0.62 ? 0.018 * cos(a * 46) * ss(0.62, 0.45, v) * ss(0.02, 0.1, v) : 0; return [-L * 0.92 + v * L * 1.62, s * H * up * R * (1 + pl) - H * 0.14 + lift(v), cos(a) * Wd * 0.62 * R * (1 + pl)]; },
      (u, v, p) => { const a = u * TAU, s = sin(a), e = s - line(v), pl = 0.5 + 0.5 * cos(a * 46), c = mix(back, top, 0.25 + s * 0.6 + fbm(p.x * 0.5, p.y * 0.5, p.z * 0.5) * 0.4), sp = noise(p.x * 1.7, p.y * 1.7, p.z * 1.7); const bb = mix(bel, gr, ss(0.62, 0.45, v) * (1 - pl) * 0.75); return mix(bb, mix(c, col('#8fd0ff'), ss(0.82, 0.9, sp) * 0.5 * ss(0.1, 0.5, s)), ss(-0.025, 0.025, e)); }, [0.26, 1, 0, 0.4], {}));
    const blue = (u, v) => mix(back, top, 0.35 + v * 0.4), M = [0.28, 1, 0, 0.4];
    const fin = (len, w, th) => surf(24, 26, (u, v) => { const a = u * TAU, k = pow(sin(PI * min(1, 0.16 + v * 0.84)), 0.7); return [v * len, sin(a) * th * k, cos(a) * w * k - pow(v, 2) * w * -0.9]; }, blue, M, { flip: true });
    for (const s of [-1, 1]) { // 胸びれと尾びれ
      const f = fin(Wd * 0.85, L * 0.12, H * 0.07); f.rotateZ(-0.32).rotateY(s > 0 ? -PI / 2 + 0.35 : PI / 2 - 0.35); if (s < 0) f.scale(1, 1, 1); f.translate(-L * 0.28, -H * 0.42, s * Wd * 0.5); g.push(f);
      const t = fin(Wd * 0.92, L * 0.13, H * 0.09); t.rotateZ(0.22).rotateY(s > 0 ? -PI / 2 + 0.55 : PI / 2 - 0.55); t.translate(L * 0.7, H * 0.5, 0); g.push(t); }
    for (const s of [-1, 1]) { const ex = -L * 0.62, ey = H * 0.14, ez = s * Wd * 0.5; g.push(ell(H * 0.17, ex, ey, ez, 1, 1.1, 0.5, col('#ffffff'), WET, 20, 14), ell(H * 0.125, ex - H * 0.012, ey, ez + s * H * 0.055, 1, 1.12, 0.45, col('#140f1e'), WET, 20, 14), ell(H * 0.042, ex - H * 0.05, ey + H * 0.06, ez + s * H * 0.105, 1, 1, 0.5, col('#ffffff'), WET, 10, 8)); }
    return g;
  },
};
export const GLOSSY = Object.keys(make);
// 特大版(d.of あり)は、元の形をそのまま引き伸ばす
export function glossGeometry(id, q = 1, d = ITEMS[id]) { Q = q; const b = d.of ? ITEMS[d.of] : d, g = mergeGeometries(make[d.of ?? id](b, q)); if (d.of) g.scale(d.k, d.k, d.k); g.computeBoundingSphere(); return g; }

// つやの膜つきの材質。1種類で全部を描く
export const peek = { value: new THREE.Vector4(0, 0, 0, 0) }; // 画面上の穴の位置x,y・半径・奥行き
export function glossMaterial(o = {}) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide, ...o });
  m.onBeforeCompile = (s) => {
    s.uniforms.uPeek = peek;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMat;varying vec4 vMat;varying vec3 vOp;varying float vUp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vMat=aMat;vOp=position;vec3 wn=normal;
      #ifdef USE_INSTANCING
        wn=mat3(instanceMatrix)*wn;
      #endif
      vUp=normalize(wn).y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vMat;varying vec3 vOp;varying float vUp;uniform vec4 uPeek;
      float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <clipping_planes_fragment>', `if(uPeek.z>0.&&vViewPosition.z<uPeek.w){float e=length(gl_FragCoord.xy-uPeek.xy)/uPeek.z;vec2 c=mod(floor(gl_FragCoord.xy/2.),4.);float b=mod(c.x*5.+c.y*7.+c.x*c.y*3.,16.)/16.;if(e<1.&&b<.86*smoothstep(1.,.6,e))discard;}
#include <clipping_planes_fragment>`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif(vMat.z>.01)diffuseColor.rgb*=1.+(vn(vOp*22.)-.5)*vMat.z;diffuseColor.rgb*=mix(.66,1.,smoothstep(-1.,.1,vUp));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMat.x;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=vMat.y;')
      .replace('#include <opaque_fragment>', `float fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.4);
      outgoingLight+=diffuseColor.rgb*(fr*.55+.06)*vMat.w;
      #include <opaque_fragment>`);
  };
  return m;
}
// 写り込み用の撮影スタジオ。左上の大きな窓と右の細い照明が、丸い食材に光の形を作る
export function studio(renderer) {
  const s = new THREE.Scene(), panel = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.62,.46,.36),vec3(.62,.72,.86),smoothstep(-.3,.7,p.y));gl_FragColor=vec4(c*.34,1.);}' })));
  panel(6.5, 5.5, -7, 11, -2, '#fff8ec', 19); panel(1.8, 9, 11, 6, 2, '#eaf4ff', 7);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.022).texture; p.dispose(); return t;
}
