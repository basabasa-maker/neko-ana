// 食べ物の立体を作る部品。面を細かく割り、へこみ・粒・つやを形そのもので作る。画像素材なし
// q = 細かさ(1=近く、0.4=遠く)。どの部品も「位置を返す関数」から作り、法線は関数の傾きから出す
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, abs, PI, sqrt, exp, max, min, pow, hypot, sign, floor } = Math, TAU = PI * 2;
const cl = (x) => max(0, min(1, x)), ss = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const col = (h) => new THREE.Color(h), mix = (a, b, t) => a.clone().lerp(b, cl(t));
const h3 = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - floor(s); };
const noise = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), L = (p, q, t) => p + (q - p) * t;
  return L(L(L(h3(i, j, k), h3(i + 1, j, k), a), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), a), b), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), a), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), a), b), c); };
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;

let Q = 1; export const setQ = (q) => { Q = q; }; const cut = (n, lo) => max(lo, Math.round(n * (Q >= 0.9 ? 1 : Q > 0.45 ? 0.75 : Q > 0.28 ? 0.5 : 0.34))); // 遠くの物は部品も粗くする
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
export { sin, cos, abs, PI, sqrt, exp, max, min, pow, hypot, sign, floor, TAU, cl, ss, col, mix, h3, noise, fbm, cut, WET, WAX, LEAF, MATTE, surf, ball, dome, ell, tube, leaf };
