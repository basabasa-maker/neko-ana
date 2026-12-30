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
function builder(W, H, start, cap = 99999) {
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
  const rand2 = (r) => r, order = (a, r) => [...shuffle(a.slice(0, 24), r), ...a.slice(24, 200)];
  const hide = (id, rand) => {
    const d = ITEMS[id], top = new Map();
    for (const o of out) if (!ITEMS[o.id].bonus) { const k = o.x.toFixed(2) + o.z.toFixed(2), h = o.y + ITEMS[o.id].half; if (!top.has(k) || top.get(k).h < h) top.set(k, { o, h }); }
    const c = order([...top.values()].filter((t) => t.h > 0.6).sort((a, b) => b.h - a.h || a.o.x - b.o.x || a.o.z - b.o.z), rand2(rand));
    const back = (o, g) => { const q = ITEMS[o.id]; return o.z - (q.shape === 'box' ? q.z / 2 : q.r) - d.r - g; };
    for (const { o } of c) for (const g of [0.04, 0.2, 0.5]) if (put(id, o.x, back(o, g))) return true;
    // すきまが無い時は、裏にある積まれていない小物をどけて場所を作る
    for (const { o } of c) { const z = back(o, 0.05); if (Math.abs(z) + d.reach > H) continue;
      const hit = out.filter((q) => spotsOf(d, o.x, z, 0).some(([x, y, r]) => q.spots.some(([a, b, e]) => Math.hypot(a - x, b - y) < e + r)));
      if (hit.length > 4 || hit.some((q) => ITEMS[q.id].bonus || ITEMS[q.id].need > 0.7 || out.some((u) => u !== q && Math.hypot(u.x - q.x, u.z - q.z) < 0.3 + ITEMS[q.id].reach && u.y > q.y + 0.1))) continue;
      for (const q of hit) out.splice(out.indexOf(q), 1); if (put(id, o.x, z)) return true; }
    return false;
  };
  // ---- 見せ場。円の場所をひとつ取り、その中に大きな山や塔を組む ----
  const zones = [];
  const free = (x, z, r) => Math.abs(x) + r <= W && Math.abs(z) + r <= H && Math.hypot(x - start[0], z - start[1]) > r + 2.4 && zones.every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + r + 0.25);
  const raw = (id, x, z, y, rot = 0) => out.push({ id, x, z, y: y + ITEMS[id].half, rot, g: zones.length + 1, spots: spotsOf(ITEMS[id], x, z, rot) });
  // 筒の塔。段ごとに半分ずらして積む
  const silo = (id, x, z, R, layers, cap = 999) => { const d = ITEMS[id], box = d.shape === 'box', w = (box ? d.x : d.r * 2) * 1.03, n = Math.max(3, Math.floor(Math.PI / Math.asin(Math.min(0.99, w / 2 / R)))), g = 2 * R * Math.sin(Math.PI / n), dy = d.shape === 'ball' ? Math.sqrt(Math.max(d.r * d.r, 4 * d.r * d.r - g * g / 4)) * 1.003 : d.half * 2;
    layers = Math.max(3, Math.min(layers, Math.floor(cap / n))); for (let k = 0; k < layers; k++) for (let i = 0; i < n; i++) { const a = (i + (k % 2) / 2) / n * Math.PI * 2; raw(id, x + Math.cos(a) * R, z + Math.sin(a) * R, k * dy, -a + Math.PI / 2); } return n * layers; };
  // 魚の塔。頭を外へ向けて放射に並べ、段ごとに回す
  const fishTower = (id, x, z, layers, cap = 999) => { const d = ITEMS[id], R = d.x * 1.02, n = Math.floor(Math.PI * 2 * (R - d.x / 2) / d.z * 0.96); layers = Math.max(4, Math.min(layers, Math.floor(cap / n))); for (let k = 0; k < layers; k++) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + k * 0.07; raw(id, x + Math.cos(a) * R, z + Math.sin(a) * R, k * d.y, Math.PI - a); } return R + d.x / 2; };
  // 四角い城。上に大物をのせる
  const block = (id, x, z, nx, nz, ny, top) => { const d = ITEMS[id], gx = (d.x ?? d.r * 2) * 1.02, gz = (d.z ?? d.r * 2) * 1.02; for (let k = 0; k < ny; k++) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) raw(id, x + (i - (nx - 1) / 2) * gx, z + (j - (nz - 1) / 2) * gz, k * d.half * 2); if (top) raw(top, x, z, ny * d.half * 2 + 0.01); };
  // 球のピラミッド
  const pyramid = (id, x, z, n) => { const r = ITEMS[id].r, g = r * 2.02; for (let k = 0; k < n; k++) for (let i = 0; i < n - k; i++) for (let j = 0; j < n - k; j++) raw(id, x + (i - (n - k - 1) / 2) * g, z + (j - (n - k - 1) / 2) * g, k * r * 1.43); };
  // 柱の束
  const columns = (id, x, z, h) => { const r = ITEMS[id].r * 1.04, hh = ITEMS[id].half * 2; for (let i = -1; i < 6; i++) { const a = i / 6 * Math.PI * 2, X = i < 0 ? x : x + Math.cos(a) * r * 2.02, Z = i < 0 ? z : z + Math.sin(a) * r * 2.02; for (let k = 0; k < Math.max(1, Math.round((i < 0 ? h : h * (i % 2 ? 0.75 : 0.5)))); k++) raw(id, X, Z, k * hh); } };
  return { out, put, ring, line, tower, fill, pile, hide, zones, free, silo, fishTower, block, pyramid, columns, raw };
}

// ---- 難易度 ----
// 0〜1。全体はゆるやかに上がり、5面ごとに山(難関)を作って、次の面で一息つかせる
export const difficulty = (n) => {
  const base = 1 - Math.exp(-n / 22), wave = [-0.10, -0.04, 0.02, 0.06, 0.18][n % 5];
  return Math.max(0, Math.min(1, 0.08 + base * 0.74 + wave));
};
const F = '果物', Y = '野菜', N = '肉', S = '魚料理';
// 名前、分類、主役の塔に積む物、床の色
const STAGE = [null,
  ['いちごの丘', [F], 'strawberry', 0], ['ピーマンの塔', [Y], 'onion', 1], ['肉まつり', [N], 'meatball', 2], ['おすしの塔', [S], 'maguro', 3],
  ['りんごの柱', [F], 'apple', 0], ['畑のめぐみ', [Y], 'piman', 1], ['からあげ山', [N], 'karaage', 4], ['あじのタワー', [S], 'aji', 2], ['ごちそう大宴会', [F, Y, N, S], 'mikan', 3],
  ['みかん山', [F], 'mikan', 2], ['かぼちゃの森', [Y], 'pumpkin', 0], ['ハンバーグ城', [N], 'hamburg', 3], ['いくらの塔', [S], 'ikura', 1], ['たこ祭り', [S], 'aji', 2],
  ['すいかの国', [F], 'peach', 4], ['巨大野菜畑', [Y], 'onion', 0], ['肉の都', [N], 'meatballL', 1], ['魚の摩天楼', [S], 'aji', 2], ['本まぐろ大宴会', [F, Y, N, S], 'apple', 3],
  // 21面から
  ['いちご大行列', [F], 'strawberry', 4], ['たまねぎ御殿', [Y], 'onion', 2], ['ウインナー街道', [N, Y], 'meatball', 0], ['回らない寿司', [S], 'maguro', 1], ['夜店ごちそう', [N, S], 'karaage', 4],
  ['もも色の谷', [F], 'peach', 1], ['ピーマン迷宮', [Y], 'piman', 3], ['肉だんご連峰', [N], 'meatball', 2], ['大漁市場', [S], 'aji', 0], ['満腹のお祭り', [F, Y, N, S], 'mikan', 4],
  ['レモン畑', [F], 'lemon', 2], ['きのこの里', [Y], 'shiitake', 0], ['ハンバーグ工場', [N], 'hamburg', 4], ['いくら大噴火', [S], 'ikura', 2], ['お弁当の国', [N, Y], 'karaage', 1],
  ['りんご大聖堂', [F], 'apple', 0], ['収穫祭', [Y], 'onion', 1], ['炭火の宮殿', [N], 'meatball', 3], ['海底神殿', [S], 'aji', 2], ['王様の晩ごはん', [F, Y, N, S], 'peach', 4],
  ['キウイ銀河', [F], 'kiwi', 4], ['トマト大洪水', [Y], 'tomato', 2], ['からあげ天国', [N], 'karaage', 0], ['寿司の超高層', [S], 'maguro', 1], ['深海の主', [S, N], 'ikura', 2],
  ['くだもの宇宙', [F], 'mikan', 1], ['野菜の大陸', [Y], 'piman', 0], ['肉の帝国', [N], 'meatballL', 3], ['魚の王国', [S], 'aji', 2], ['まるのみ大感謝祭', [F, Y, N, S], 'apple', 4]];
export function plan(n) {
  const d = difficulty(n), t = Math.min(1, Math.max(0, n - 1) / 18), u = Math.max(0, n - 19) / 30;
  return { d, t, u, boss: n % 5 === 4,
    slack: lerp(1.7, 1.12, d),       // 制限時間 = 人に近い自動プレイの秒数 × これ
    grow: lerp(0.95, 1.25, d),       // 大きいほど、穴の成長に多くの点が要る
    W: lerp(10.5, 24, t) + 12 * u,   // 床の横幅の半分。1面は8.5
    count: Math.round(lerp(340, 1750, t) + 1850 * u), // 物の数
    tall: lerp(5.5, 17, t) + 6 * u,  // 塔の高さ
    pairs: Math.round(lerp(2, 7, t) + 4 * u),// 左右対称に置く見せ場の組数
    big: lerp(1.5, 2.45, t) + 0.75 * u, // いちばん大きい物(needの上限)
    seed: 4000 + n * 77 };
}
// 検査で落ちた面だけ、並びの元の数を変える
const RESEED = { 48: 3 };
function generate(n) {
  const p = plan(n), [name, kinds, hero, floor] = STAGE[n], W = p.W, H = W * 1.32, start = n % 2 ? [0, H * 0.7] : [0, H * 0.12];
  return { name, W, H, start, floor, t: p.t, grow: p.grow, boss: p.boss, build(b) {
    const R = rng(p.seed + (RESEED[n] ?? 0) * 13), pick = (a) => a[R() * a.length | 0], all = Object.values(ITEMS).filter((i) => !i.bonus && i.need <= p.big), order = shuffle(kinds, R); let turn = 0;
    // 大きさで選ぶ。分類に無ければ他から借りる。種類が増えすぎないよう、使った物を優先
    const used = new Set(), sel = (lo, hi, ok = () => true) => { const c = all.filter((i) => i.need > lo && i.need <= hi && ok(i)); let own = c.filter((i) => i.kind === order[turn % order.length]); turn++; if (!own.length) own = c.filter((i) => kinds.includes(i.kind)); if (!own.length) own = c; if (!own.length) return null; const again = own.filter((i) => used.has(i.id)), r = again.length && used.size > 12 ? pick(again) : pick(own); used.add(r.id); return r; };
    const flat = (i) => i.shape === 'cyl' || i.shape === 'box', tiny = sel(0, 0.41), small = [sel(0.41, 0.6), sel(0.41, 0.64), sel(0.5, 0.75)], far = Math.hypot(W, H + Math.abs(start[1]));
    const D = ITEMS[hero], [sx, sz] = start; used.add(hero);
    // 主役の塔。遠くからも見える高さにする
    const hz = n % 2 ? -H * 0.2 : -H * 0.5, layers = (d, h) => Math.max(3, Math.round(h / (d.half * (d.shape === 'ball' ? 1.75 : 2))));
    let hr; if (hero === 'aji') { hr = b.fishTower('aji', 0, hz, layers(D, p.tall)); } else { hr = Math.max(D.reach * 2.1, lerp(1.3, 2.4, p.t) + p.u); b.silo(hero, 0, hz, hr, layers(D, p.tall), Math.round(230 + 200 * p.u)); hr += D.reach; }
    const giant = n === 14 ? ITEMS.tako : n >= 20 ? ITEMS[['honmaguro', 'watermelonL', 'tako', 'chickenL', 'pumpkinL'][n % 5]] : n >= 18 ? ITEMS.honmaguro : sel(p.big * 0.72, p.big, (i) => i.id !== hero) ?? ITEMS.watermelon; used.add(giant.id);
    let rr = hr + 0.3; for (const it of [small[0], small[1]]) { rr += it.reach; b.ring(it.id, 0, hz, rr, rr, Math.floor(Math.PI * 2 * rr / (it.reach * 2 + 0.2))); rr += it.reach + 0.25; } b.zones.push([0, hz, rr]);
    // 左右対称に、柱・山・城・筒・大物を置く。出発点から遠いほど大きい物
    const per = p.count * 0.6 / p.pairs / 2, TY = shuffle(['silo', 'giant', 'block', 'pyramid', 'columns', kinds.includes(S) ? 'fish' : 'silo'], R);
    for (let k = 0; k < p.pairs; k++) {
      let best = null; for (let q = 0; q < 160; q++) { const r = (lerp(1.6, 3.4, p.t) + p.u) * (0.8 + R() * 0.5), x = r + 0.3 + R() * (W - r * 2 - 0.4), z = (R() * 2 - 1) * (H - r); if (!b.free(x, z, r) || !b.free(-x, z, r)) continue; const m = Math.min(...b.zones.map((o) => Math.hypot(o[0] - x, o[1] - z) - o[2] - r)); if (!best || r + Math.min(m, 3) * 0.3 > best.v) best = { x, z, r, v: r + Math.min(m, 3) * 0.3 }; }
      if (!best) break; const { x, z, r } = best, f = Math.min(1, Math.hypot(x - sx, z - sz) / far), want = lerp(0.5, p.big * 0.62, Math.max(f, (k + 1) / p.pairs * 0.9)), h = p.tall * (0.5 + R() * 0.45), type = TY[k % TY.length]; let ok = false;
      const it = (g) => sel(want * 0.75, want * 1.5, g) ?? sel(0.4, 1, g);
      if (type === 'silo') { const d = it((i) => i.shape !== 'cap' && i.reach * 3.2 < r); if (d) { for (const s of [-1, 1]) b.silo(d.id, s * x, z, r - d.reach, layers(d, h), per * 1.3); ok = true; } }
      if (type === 'fish' && r > 2.3) { for (const s of [-1, 1]) b.fishTower('aji', s * x, z, layers(ITEMS.aji, h), per * 1.3); ok = true; }
      if (type === 'block') { const d = it((i) => flat(i) && i.reach * 2.6 < r); if (d) { const w = d.x ?? d.r * 2, e = d.z ?? d.r * 2, a = Math.max(1, Math.floor(r * 1.36 / w)), c = Math.max(1, Math.floor(r * 1.36 / e)), top = all.filter((i) => i.shape !== 'cap' && i.reach < r * 0.62 && i.need > d.need && kinds.includes(i.kind)).sort((q, w) => w.need - q.need)[0]; if (top) used.add(top.id); for (const s of [-1, 1]) b.block(d.id, s * x, z, a, c, Math.max(2, Math.min(10, Math.round(h * 0.5 / (d.half * 2)), Math.ceil(per * 1.2 / a / c))), top?.id); ok = true; } }
      if (type === 'pyramid') { const d = it((i) => i.shape === 'ball' && i.r * 4 < r); if (d) { const m = Math.min(6, Math.floor(r * 1.4 / (d.r * 2.02))); for (const s of [-1, 1]) b.pyramid(d.id, s * x, z, m); ok = true; } }
      if (type === 'columns') { const d = it((i) => i.shape === 'cyl' && i.r * 3.2 < r) ?? sel(0.4, 1.2, (i) => i.shape === 'cyl' && i.r * 3.2 < r); if (d) { for (const s of [-1, 1]) b.columns(d.id, s * x, z, Math.min(h / (d.half * 2), per / 4.7)); ok = true; } }
      if (!ok) for (const s of [-1, 1]) b.put(giant.id, s * x, z, 0, s > 0 ? 0.5 : Math.PI - 0.5);
      b.zones.push([x, z, r], [-x, z, r]);
    }
    // 残りの床は、食べ物ごとに区画を分けて敷きつめる
    const near0 = 2.9 + p.t * 1.6; b.fill(tiny.id, sx - 5, sz - 5, sx + 5, sz + 5, tiny.reach * 2 + 0.24, (x, z) => Math.hypot(x - sx, z - sz) < near0);
    const K = 5 + Math.round(p.t * 8 + p.u * 5), seeds = Array.from({ length: K }, (_, i) => { const x = R() * W, z = (i + 0.5 + (R() - 0.5) * 0.7) / K * 2 * H - H, f = Math.min(1, Math.hypot(x, z - sz) / far); return { x, z, d: f < 0.18 ? tiny : f < 0.42 || R() < 0.3 ? pick(small) : sel(0.6, lerp(0.85, 1.5, p.t), (i) => i.id !== 'aji'), sq: R() < 0.5 }; });
    const near = (x, z) => seeds.reduce((a, s) => { const e = (s.x - x) ** 2 + (s.z - z) ** 2; return e < a[0] ? [e, s] : a; }, [1e9, null])[1], base = b.out.length;
    for (let m = 1; m < 6; m *= 1.12) { b.out.length = base; for (const s of seeds) { const g = (s.d.reach * 2 + 0.22) * m, gz = (s.d.shape === 'cap' || s.d.shape === 'box' ? ((s.d.r ?? s.d.z / 2) * 2 + 0.3) * m : g) * (s.sq ? 1 : 0.87); let row = 0;
      for (let z = -H + gz / 2 + 0.2; z < H; z += gz, row++) for (let x = (s.sq ? 0.5 : (row % 2) / 2) * g; x < W; x += g) for (const q of x ? [-1, 1] : [1]) if (near(x, z) === s && b.zones.every((o) => Math.hypot(o[0] - q * x, o[1] - z) > o[2] + s.d.reach)) b.put(s.d.id, q * x, z); }
      if (b.out.length <= p.count) break; }
  } };
}
const HAND = [
  { name: 'はじめてのごはん', floor: 0, W: 8.5, H: 11, start: [0, 3.9], grow: 1, build(b) { // 猫の顔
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
];
export const COUNT = 50;
export const LEVELS = Array.from({ length: COUNT }, (_, n) => { const L = HAND[n] ?? generate(n); return { ...L, n, d: difficulty(n), boss: n % 5 === 4, time: TUNE[n]?.time ?? 120 }; });
export function layout(L) {
  const b = builder(L.W, L.H, L.start, L.cap); L.build(b);
  const R = rng(500 + L.n); b.hide('can', R); if (L.n > 0) b.hide('stick', R);
  return b.out;
}
// 面の指紋。検査した面と、端末で出る面が同じかを比べる
export const print = (L) => { let h = 7; for (const o of layout(L)) for (const c of `${o.id}${o.x.toFixed(1)}${o.z.toFixed(1)}`) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h; };
