import { ITEMS } from './items.js';
import TUNE from './tuning.js';
// 面の設計。x=横、z=奥行き(手前が+)。床は 幅2*W、奥行き2*H。
// 1〜3面は手で配置。4面からは plan() の難易度に合わせて自動で組み立てる。

export const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// sort に乱数を渡す混ぜ方はブラウザごとに結果が変わるので使わない
const shuffle = (a, R) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lerp = (a, b, t) => a + (b - a) * t;
const spotsOf = (d, x, z, rot) => {
  if (d.shape === 'cap' || d.shape === 'box') {
    const len = d.shape === 'cap' ? d.len : d.x, r = d.shape === 'cap' ? d.r : d.z / 2 * 1.12, L = Math.max(0, len / 2 - r * 0.86), a = [];
    for (let i = -3; i <= 3; i++) a.push([x + Math.cos(rot) * L * i / 3, z - Math.sin(rot) * L * i / 3, r]);
    return a;
  }
  return [[x, z, d.r]];
};
function builder(W, H, start, cap = 999) {
  const out = [];
  const put = (id, x, z, y = 0, rot = 0) => {
    const d = ITEMS[id], pts = spotsOf(d, x, z, rot);
    if (out.length >= cap && !d.bonus) return false;
    for (const [ax, az, ar] of pts) if (Math.abs(ax) + ar > W || Math.abs(az) + ar > H || (!y && Math.hypot(ax - start[0], az - start[1]) < ar + 0.72)) return false;
    for (const o of out) {
      if (Math.abs((y + d.half) - o.y) >= d.half + ITEMS[o.id].half - 0.005) continue;
      for (const [ax, az, ar] of pts) for (const [bx, bz, br] of o.spots) if (Math.hypot(ax - bx, az - bz) < ar + br - 0.01) return false;
    }
    out.push({ id, x, z, y: y + d.half, rot, spots: pts }); return true;
  };
  // 下の段が置けた時だけ上へ積む
  const tower = (id, x, z, n, rot = 0) => { let k = 0; while (k < n && put(id, x, z, k * ITEMS[id].half * 2, rot + (ITEMS[id].shape === 'box' ? (k % 2) * 0.12 : 0))) k++; return k; };
  const ring = (id, cx, cz, rx, rz, n, o = {}) => { for (let i = 0; i < n; i++) { const a = (o.from ?? 0) + i / n * (o.arc ?? Math.PI * 2), k = o.wave ? 1 + o.wave * Math.cos(a * (o.petals ?? 5)) : 1;
    tower(id, cx + Math.cos(a) * rx * k, cz + Math.sin(a) * rz * k, o.stack ?? 1, -a + (o.radial ? 0 : Math.PI / 2)); } };
  const line = (id, x1, z1, x2, z2, n, rot, stack = 1) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; tower(id, x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, stack, rot ?? -Math.atan2(z2 - z1, x2 - x1)); } };
  const fill = (id, x1, z1, x2, z2, gap, test = () => true) => { let row = 0; for (let z = z1; z <= z2 + 1e-6; z += gap * 0.87, row++) for (let x = x1 + (row % 2) * gap / 2; x <= x2 + 1e-6; x += gap) if (test(x, z)) put(id, x, z); };
  // 丸い物をピラミッドに積む
  const pile = (id, x, z, n) => { const r = ITEMS[id].r, g = r * 2.02; for (let k = 0; k < n; k++) for (let i = 0; i < n - k; i++) for (let j = 0; j < n - k; j++) {
    const px = x + (i - (n - k - 1) / 2) * g, pz = z + (j - (n - k - 1) / 2) * g; if (!k) put(id, px, pz); else if (out.filter((o) => o.id === id && Math.abs(o.y - (r + (k - 1) * r * 1.43)) < 0.01 && Math.hypot(o.x - px, o.z - pz) < g * 0.75).length === 4) out.push({ id, x: px, z: pz, y: r + k * r * 1.43, rot: 0, spots: spotsOf(ITEMS[id], px, pz, 0) }); } };
  // 猫のおやつを、背の高い物の「カメラから見て裏側」に隠す
  const hide = (id, rand) => {
    const d = ITEMS[id], top = new Map();
    for (const o of out) if (!ITEMS[o.id].bonus) { const k = o.x.toFixed(2) + o.z.toFixed(2), h = o.y + ITEMS[o.id].half; if (!top.has(k) || top.get(k).h < h) top.set(k, { o, h }); }
    const c = shuffle([...top.values()].filter((t) => t.h > 0.6).sort((a, b) => b.h - a.h || a.o.x - b.o.x || a.o.z - b.o.z).slice(0, 16), rand);
    const back = (o, g) => { const q = ITEMS[o.id]; return o.z - (q.shape === 'box' ? q.z / 2 : q.r) - d.r - g; };
    for (const { o } of c) for (const g of [0.04, 0.2, 0.5]) if (put(id, o.x, back(o, g))) return true;
    // すきまが無い時は、裏にある積まれていない小物をどけて場所を作る
    for (const { o } of c) { const z = back(o, 0.05); if (Math.abs(z) + d.reach > H) continue;
      const hit = out.filter((q) => spotsOf(d, o.x, z, 0).some(([x, y, r]) => q.spots.some(([a, b, e]) => Math.hypot(a - x, b - y) < e + r)));
      if (hit.length > 4 || hit.some((q) => ITEMS[q.id].bonus || ITEMS[q.id].need > 0.7 || out.some((u) => u !== q && Math.hypot(u.x - q.x, u.z - q.z) < 0.3 + ITEMS[q.id].reach && u.y > q.y + 0.1))) continue;
      for (const q of hit) out.splice(out.indexOf(q), 1); if (put(id, o.x, z)) return true; }
    return false;
  };
  return { out, put, ring, line, tower, fill, pile, hide };
}

// ---- 難易度 ----
// 0〜1。全体はゆるやかに上がり、5面ごとに山(難関)を作って、次の面で一息つかせる
export const difficulty = (n) => {
  const base = 1 - Math.exp(-n / 22), wave = [-0.10, -0.04, 0.02, 0.06, 0.18][n % 5];
  return Math.max(0, Math.min(1, 0.08 + base * 0.74 + wave));
};
const THEMES = [
  { name: '果物どっさり', kinds: ['果物'] }, { name: '畑のめぐみ', kinds: ['野菜'] }, { name: '肉まつり', kinds: ['肉'] }, { name: '魚づくし', kinds: ['魚料理'] },
  { name: 'ごちそう大宴会', kinds: ['果物', '野菜', '肉', '魚料理'] },
];
export function plan(n) {
  const d = difficulty(n);
  return { d, boss: n % 5 === 4,
    slack: lerp(1.75, 1.08, d),      // 制限時間 = 人に近い自動プレイの秒数 × これ
    grow: lerp(0.95, 1.35, d),       // 大きいほど、穴の成長に多くの点が要る
    stack: Math.round(lerp(1, 7, d)),// 塔の高さ
    bands: Math.round(lerp(4, 7, d)),// 輪の数(物の量)
    guard: lerp(0, 0.5, d),          // 大きい物が小さい物の通り道をふさぐ割合
    seed: 1000 + n * 77 };
}
// 検査で落ちた面だけ、並びの元の数を変える
const RESEED = { 19: 1 };
function generate(n) {
  const p = plan(n), T = THEMES[n % 5], W = lerp(8, 9.6, p.d), H = lerp(10.5, 13, p.d);
  const start = n % 3 === 1 ? [0, H * 0.72] : [0, 0];
  return { name: T.name, W, H, start, grow: p.grow, boss: p.boss, d: p.d, cap: Math.round(lerp(250, 400, p.d)), build(b) {
    const R = rng(p.seed + (RESEED[n] ?? 0) * 13), pick = (a) => a[R() * a.length | 0];
    const all = Object.values(ITEMS).filter((i) => !i.bonus);
    // 分類の中に足りない大きさがあれば、他の分類から借りる
    // 大宴会の面は、分類を順ぐりに使って必ず混ぜる
    const order = T.kinds.length > 1 ? shuffle(T.kinds, R) : null; let turn = 0;
    const cls = (lo, hi) => { if (order) for (let i = 0; i < 4; i++) { const k = order[(turn + i) % 4], c = all.filter((q) => q.need > lo && q.need <= hi && q.kind === k); if (c.length) { turn += i + 1; return c; } } const own = all.filter((i) => i.need > lo && i.need <= hi && T.kinds.includes(i.kind)); return own.length ? own : all.filter((i) => i.need > lo && i.need <= hi); };
    const tiny = pick(cls(0, 0.41)), small = [pick(cls(0.41, 0.6)), pick(cls(0.41, 0.63))], mid = [pick(cls(0.63, 0.86)), pick(cls(0.63, 0.96))], large = pick(cls(0.86, 1.3)), giant = pick(cls(1.3, 2));
    const [cx, cz] = start, petals = 3 + (R() * 5 | 0), wave = n % 3 === 2 ? 0.1 + R() * 0.08 : 0, reach = Math.hypot(W, H * 1.6);
    // 隅と縁に大物
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.tower(giant.id, sx * (W - giant.r - 0.15), sz * (H - giant.r - 0.15), giant.shape === 'cyl' && p.stack > 2 ? 2 : 1);
    if (R() < p.guard * 2) { const g = R() < 0.5 ? 1 : -1; b.put(giant.id, g * W * 0.45, cz > 0 ? 0 : -H * 0.45); b.put(giant.id, -g * W * 0.45, cz > 0 ? -H * 0.3 : H * 0.45); }
    // 出発点のまわりは必ず小さい物
    b.fill(tiny.id, cx - 2.6, cz - 2.6, cx + 2.6, cz + 2.6, tiny.reach * 2 + 0.26, (x, z) => Math.hypot(x - cx, z - cz) < 2.5);
    // 輪・花・放射・塔・山を外へ向かって並べる
    let r = 3.1, k = 0;
    while (r < reach && k < p.bands + 6) {
      const far = k / p.bands, it = k % 3 === 2 && far > 0.25 ? (far > 0.6 ? large : pick(mid)) : far < 0.35 ? pick(small) : R() < 0.3 ? tiny : pick([...small, ...mid]);
      const tall = it.shape === 'cyl' || it.shape === 'box', radial = !['ball', 'cyl'].includes(it.shape) && R() < 0.5, w = radial ? it.reach : it.shape === 'box' ? it.z / 2 : it.r;
      r += w; const pitch = (radial ? (it.r ?? it.z / 2) : it.reach) * 2 + 0.22 + R() * 0.3, cnt = Math.max(3, Math.floor(Math.PI * 2 * r * (1 - wave) / pitch));
      const stack = tall ? Math.max(1, Math.min(p.stack, Math.round(p.stack * (0.5 + R() * 0.7)))) : 1;
      b.ring(it.id, cx, cz, r, r, tall && stack > 2 ? Math.ceil(cnt * 0.6) : cnt, { radial, stack, wave, petals, from: R() });
      r += w + 0.24; k++;
    }
    // すきまに山と小物
    for (let i = 0; i < 3 + p.d * 5; i++) { const s = pick(small.filter((q) => q.shape === 'ball').concat(tiny.shape === 'ball' ? tiny : [])) ?? ITEMS.tomato; b.pile(s.id, (R() * 2 - 1) * (W - 1.4), (R() * 2 - 1) * (H - 1.4), p.d > 0.45 ? 3 : 2); }
    b.fill(tiny.id, -W + 0.6, -H + 0.6, W - 0.6, H - 0.6, 1.5 - p.d * 0.35);
  } };
}
const HAND = [
  { name: 'はじめてのごはん', W: 8.5, H: 11, start: [0, 3.9], grow: 1, build(b) { // 猫の顔
    b.put('pumpkin', -3, -1.6); b.put('pumpkin', 3, -1.6);
    b.ring('strawberry', -3, -1.6, 1.62, 1.62, 14); b.ring('strawberry', 3, -1.6, 1.62, 1.62, 14);
    b.put('apple', 0, 0.6);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = i / 5 * Math.PI; b.put('tomato', s * (1.25 + Math.cos(a) * 0.92), 1.7 + Math.sin(a) * 0.75); }
    b.ring('mikan', 0, 0, 7.2, 5.9, 40);
    b.line('carrot', -6.6, -4.6, -5.6, -8.6, 3); b.line('carrot', -5, -8.9, -2.6, -6.6, 3);
    b.line('carrot', 6.6, -4.6, 5.6, -8.6, 3); b.line('carrot', 5, -8.9, 2.6, -6.6, 3);
    b.ring('shiitake', -4.7, -6.8, 0.6, 0.6, 3); b.ring('shiitake', 4.7, -6.8, 0.6, 0.6, 3);
    for (const s of [-1, 1]) { b.put('nasu', s * 5.3, 1.1, 0, s * 0.12); b.put('nasu', s * 5, 2.4, 0, -s * 0.2); }
    b.fill('blueberry', -6, -5, 6, 5, 0.72, (x, z) => (x / 6.3) ** 2 + (z / 5) ** 2 < 1);
    b.line('peach', -7, 6.9, 7, 6.9, 8); b.line('apple', -4.4, 9.2, 4.4, 9.2, 6);
    b.line('corn', -2.2, -10, 2.2, -10, 2, 0); b.line('strawberry', -2, -8.6, 2, -8.6, 6); b.line('kiwi', -1.6, -7.4, 1.6, -7.4, 4);
    b.put('watermelon', -6.8, 9.4); b.put('watermelon', 6.8, 9.4);
  } },
  { name: '塔をくずせ', W: 8.5, H: 11.5, start: [0, 9.6], grow: 1, build(b) {
    b.fill('meatball', -3, 7.4, 3, 11, 0.68);
    b.line('tomato', -7.8, 8, -4, 8, 6); b.line('tomato', 4, 8, 7.8, 8, 6); b.line('wiener', -7.6, 9.2, -4.2, 9.2, 3); b.line('wiener', 4.2, 9.2, 7.6, 9.2, 3);
    b.line('tomato', -7.8, 10.5, -4, 10.5, 6); b.line('tomato', 4, 10.5, 7.8, 10.5, 6);
    [2, 3, 4, 6, 4, 3, 2].forEach((n, i) => b.tower('ikura', -6 + i * 2, 5.4, n));
    b.line('karaage', -7, 3.7, 7, 3.7, 11);
    b.tower('hamburg', -6.6, 1.2, 7); b.tower('hamburg', 6.6, 1.2, 7); b.tower('hamburg', -4.6, 1.2, 4); b.tower('hamburg', 4.6, 1.2, 4);
    b.tower('salmon', 0, 0.6, 9); b.ring('mikan', 0, 0.6, 2.3, 2.1, 12);
    b.line('ebifry', -7, -1.4, 7, -1.4, 8, Math.PI / 2);
    b.tower('pineapple', -6.4, -4.6, 2); b.tower('pineapple', 6.4, -4.6, 2);
    b.ring('carrot', 0, -5.4, 3.4, 2.8, 12, { radial: true }); b.tower('pumpkin', 0, -5.4, 3);
    b.line('mikan', -3.8, -8.9, 3.8, -8.9, 6); b.put('chicken', -6.6, -9.4); b.put('chicken', 6.6, -9.4); b.line('bonemeat', -2.8, -10.6, 2.8, -10.6, 2, 0);
  } },
  { name: 'おすし大回転', W: 9.5, H: 12.5, start: [0, 0], grow: 1.1, build(b) {
    for (let i = 0; i < 60; i++) { const a = 1.2 + i * 0.62 / Math.sqrt(1 + i * 0.12), r = 1.1 + a * 0.2; b.put(i < 34 ? 'blueberry' : 'tomato', Math.cos(a) * r, Math.sin(a) * r); }
    b.ring('ikura', 0, 0, 4.4, 4.4, 22, { stack: 2 }); b.ring('maguro', 0, 0, 5.6, 5.6, 24); b.ring('ebifry', 0, 0, 7.1, 7.1, 32, { radial: true });
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      b.tower('tai', sx * 7.9, sz * 10.9, 3); b.tower('salmon', sx * 5.2, sz * 11.4, 5); b.tower('hamburg', sx * 8.6, sz * 8.4, 4); b.pile('lemon', sx * 5.6, sz * 9.2, 2); b.tower('pineapple', sx * 3.2, sz * 11.3, 1);
    }
    b.put('watermelon', 0, -10.6); b.put('watermelon', 0, 10.6);
    for (const s of [-1, 1]) b.line('peach', s * 8.8, -5.5, s * 8.8, 5.5, 7);
    b.fill('tomato', -4, -9.9, 4, 9.9, 0.8, (x, z) => Math.hypot(x, z) > 8.2);
  } },
];
export const COUNT = 20;
export const LEVELS = Array.from({ length: COUNT }, (_, n) => { const L = HAND[n] ?? generate(n); return { ...L, n, d: difficulty(n), boss: n % 5 === 4, time: TUNE[n]?.time ?? 120 }; });
export function layout(L) {
  const b = builder(L.W, L.H, L.start, L.cap); L.build(b);
  const R = rng(500 + L.n); b.hide('can', R); if (L.n > 0) b.hide('stick', R);
  return b.out;
}
// 面の指紋。検査した面と、端末で出る面が同じかを比べる
export const print = (L) => { let h = 7; for (const o of layout(L)) for (const c of `${o.id}${o.x.toFixed(1)}${o.z.toFixed(1)}`) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; };
