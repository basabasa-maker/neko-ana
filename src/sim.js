// 遊びの中身(画面とは無関係)。test/play.mjs からも同じものを動かす。
import RAPIER from '@dimforge/rapier3d-compat';
import { ITEMS, RADII, BASE_MAX } from './items.js';
import { LEVELS, layout } from './levels.js';
export const initPhysics = () => RAPIER.init();
const G = (m, f) => ((m << 16) | f) >>> 0;
const FLAT = 1, RING = 2, ITEM = 4, WALL = 8;
const FAR = G(ITEM, FLAT | ITEM | WALL), NEAR = G(ITEM, RING | ITEM | WALL), NONE = G(ITEM, 0), SLIP = G(ITEM, RING | WALL);
const GROW = [0.04, 0.11, 0.2, 0.31, 0.43, 0.55, 0.67, 0.78];
const SEG = 24, SPAN = 8, DEPTH = 3;
export const DT = 1 / 60;

export class Sim {
  constructor(n) {
    const L = this.level = typeof n === 'number' ? LEVELS[n] : n;
    const w = this.world = new RAPIER.World({ x: 0, y: -26, z: 0 });
    w.timestep = DT;
    const box = (x, y, z, hx, hy, hz, g) => w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setCollisionGroups(g).setFriction(0.8));
    box(0, -1, 0, L.W + 6, 1, L.H + 6, G(FLAT, ITEM));
    for (const s of [-1, 1]) { box(s * (L.W + 1), 10, 0, 1, 14, L.H + 2, G(WALL, ITEM)); box(0, 10, s * (L.H + 1), L.W + 2, 14, 1, G(WALL, ITEM)); }
    this.items = layout(L).map((o) => {
      const d = ITEMS[o.id];
      const lying = d.shape === 'cap';
      const q = lying ? mul(yaw(o.rot), { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }) : yaw(o.rot);
      const body = w.createRigidBody((o.g ? RAPIER.RigidBodyDesc.fixed() : RAPIER.RigidBodyDesc.dynamic()).setTranslation(o.x, o.y, o.z).setRotation(q)
        .setLinearDamping(0.25).setAngularDamping(d.shape === 'ball' ? 2.2 : 1));
      const c = w.createCollider(shape(d).setDensity(1).setFriction(0.75).setRestitution(0.02).setCollisionGroups(FAR), body);
      body.sleep();
      return { d, body, c, state: 0, near: false, g: o.g, x: o.x, y: o.y, z: o.z, p: body.translation(), q: body.rotation() };
    });
    // 塔や山は、穴が触れるまで固定しておく。触れた物と、その上に乗っている物だけが崩れる
    const gs = {}; for (const i of this.items) if (i.g) (gs[i.g] ??= []).push(i);
    for (const k in gs) for (const a of gs[k]) a.above = gs[k].filter((b) => b.y > a.y + 0.05 && b.y - a.y < a.d.half + b.d.half + 0.12 && Math.hypot(a.x - b.x, a.z - b.z) < (a.d.reach + b.d.reach) * 0.92);
    // 位置 p と向き q は動いた物だけ読み直す。止まった物は前の値のまま使えるので、数が多くても軽い
    this.byBody = new Map(this.items.map((i) => [i.body.handle, i])); this.moving = new Set();
    this.left = this.total = this.items.filter((i) => !i.d.bonus).length;
    this.cap = Math.min(RADII.length - 1, Math.max(BASE_MAX, L.top ?? 0) + 2); this.extra = 0; this.big = 0; this.magnet = 0; // おやつで増えた分、大きくなる残り秒、吸い寄せの残り秒
    this.score = 0; this.time = 0; this.size = 0;
    this.hole = { x: L.start[0], z: L.start[1], r: RADII[0], vx: 0, vz: 0 };
    this.ringBody = w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    this.ring = [];
    this.makeRing();
    // 成長の節目は全体の点数の割合で決める。ただし、その時点で入る物の75%を超えない。だから必ず全部食べ切れる
    const big = Math.max(...this.items.map((i) => i.d.need)), end = L.top ?? BASE_MAX;
    const all = this.items.reduce((a, i) => a + (i.d.bonus ? 0 : i.d.pts), 0);
    this.steps = [];
    for (let s = 0; s < end && RADII[s] < big * 1.12; s++) {
      const avail = this.items.reduce((a, i) => a + (!i.d.bonus && i.d.need <= RADII[s] ? i.d.pts : 0), 0);
      this.steps.push(Math.max((this.steps[s - 1] ?? 0) + 5, Math.round(L.top ? Math.min(avail * 0.5, all * ((s + 1) / end) ** 2.3 * 0.8) : Math.min(avail * 0.75, all * GROW[s] ** (1 + 0.4 * (L.t ?? 0)) * L.grow))));
    }
    // 全部入る大きさになった後も、終わり近くまで食べるほど大きくなる
    const k = this.steps.length, top = L.top ?? Math.min(BASE_MAX, Math.round(7 + 2 * (L.t ?? 0))), from = this.steps[k - 1] ?? 0;
    for (let i = 1; i <= top - k; i++) this.steps.push(Math.max(this.steps.at(-1) + 5, Math.round(from + Math.max(0, all * 0.88 - from) * (i / (top - k)) ** 1.15)));
    this.events = [];
  }
  makeRing() {
    for (const c of this.ring) this.world.removeCollider(c, false);
    const r = this.hole.r, R = r + SPAN; this.ring = [];
    for (let i = 0; i < SEG; i++) {
      const p = [];
      for (const a of [i, i + 1]) { const t = a / SEG * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        p.push(c * r, 0, s * r, c * R, 0, s * R, c * r, -DEPTH, s * r, c * R, -DEPTH, s * R); }
      this.ring.push(this.world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(p)).setFriction(0.5).setCollisionGroups(G(RING, ITEM)), this.ringBody));
    }
  }
  // 実際の穴のサイズ = 点数での成長 + おやつ + お助け
  get level2() { return Math.min(this.cap, this.size + this.extra + (this.big > 0 ? 2 : 0)); }
  get speed() { return 5 + this.hole.r * 2.1; }
  get growth() { const a = this.steps[this.size - 1] ?? 0, b = this.steps[this.size]; return b === undefined ? 1 : Math.min(1, (this.score - a) / (b - a)); }
  // ix,iz: -1〜1 の向き
  step(ix, iz) {
    const h = this.hole, L = this.level;
    const m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; }
    h.vx += (ix * this.speed - h.vx) * 0.25; h.vz += (iz * this.speed - h.vz) * 0.25;
    const mx = L.W - h.r * 0.65, mz = L.H - h.r * 0.65;
    const ox = h.x, oz = h.z;
    h.x = Math.max(-mx, Math.min(mx, h.x + h.vx * DT)); h.z = Math.max(-mz, Math.min(mz, h.z + h.vz * DT));
    h.vx = (h.x - ox) / DT; h.vz = (h.z - oz) / DT;
    this.big = Math.max(0, this.big - DT); this.magnet = Math.max(0, this.magnet - DT);
    const target = RADII[this.level2];
    if (h.r !== target) { h.r = h.r < target ? Math.min(target, h.r + DT * 1.1) : Math.max(target, h.r - DT * 1.1); this.makeRing(); }
    this.ringBody.setTranslation({ x: h.x, y: 0, z: h.z }, false);
    this.blocked = null;
    for (const it of this.items) {
      if (it.state === 2) continue;
      const b = it.body, p = it.p;
      const dx = h.x - p.x, dz = h.z - p.z, dist = Math.hypot(dx, dz);
      if (it.state === 1) {
        const v = b.linvel();
        b.setLinvel({ x: h.vx + dx * 5, y: Math.min(v.y, -2.5), z: h.vz + dz * 5 }, true);
        if (p.y < -7) { it.state = 2; this.byBody.delete(b.handle); this.moving.delete(it); this.world.removeRigidBody(b); it.body = it.c = null; }
        continue;
      }
      if (this.magnet > 0 && it.d.need <= h.r && dist < h.r + 3.4 && dist > h.r * 0.6) {
        const v = b.linvel(), k = 0.75 / dist; b.setLinvel({ x: v.x * 0.94 + dx * k, y: v.y, z: v.z * 0.94 + dz * k }, true);
      }
      const lim = h.r + it.d.reach + (it.near ? 0.7 : 0.35);
      if (dist < lim) {
        if (it.g) this.release(it);
        if (!it.near) { it.near = true; it.c.setCollisionGroups(NEAR); it.c.setFriction(0.2); }
        b.wakeUp();
        // 塔の下でつかえないように。穴の上にあって入る大きさなら、床の高さの物はすぐ飲み込み、上の段は引き下ろす
        if (it.d.need <= h.r && dist < h.r * 0.8 && it.d.shape !== 'cap') {
          if (p.y < it.d.half + 0.25) { it.over = (it.over ?? 0) + DT; if (it.over > 0.1) { this.swallow(it); continue; } }
          else { const v = b.linvel(); it.hang = v.y > -0.8 ? (it.hang ?? 0) + DT : 0; if (it.hang > 0.15 && !it.slip) { it.slip = true; it.c.setCollisionGroups(SLIP); } if (v.y > -14) b.setLinvel({ x: v.x * 0.96 + dx * 0.06, y: v.y - 0.5, z: v.z * 0.96 + dz * 0.06 }, true); }
        }
        if (dist < h.r * 0.95 && p.y < it.d.reach + 0.6) {
          const ax = it.d.shape === 'cap' ? axisY(b.rotation()) : null;
          if (it.d.need <= h.r && ax && Math.abs(ax.y) < 0.25) {
            // 長い物は真ん中だと橋になるので、少し待ってから傾けて落とす
            const v = b.linvel(); it.over = dist < h.r * 0.55 ? (it.over ?? 0) + DT : 0;
            b.setLinvel({ x: v.x + dx * 0.1, y: v.y - 0.12, z: v.z + dz * 0.1 }, true);
            if (it.over > 0.1) { b.setAngvel({ x: -ax.z * 7, y: 0, z: ax.x * 7 }, true); this.swallow(it); continue; }
          } else if (it.d.need <= h.r) { const v = b.linvel(); b.setLinvel({ x: v.x + dx * 0.12, y: v.y - 0.12, z: v.z + dz * 0.12 }, true); }
          else this.blocked = it;
        }
        if (dist < h.r && p.y < -0.12) {
          this.swallow(it);
          continue;
        }
      } else if (it.near) { it.near = it.slip = false; it.over = it.hang = 0; it.c.setCollisionGroups(FAR); it.c.setFriction(0.75); b.wakeUp(); }
      // 万一はみ出した物は台の上へ戻す
      if (p.y < -1 || Math.abs(p.x) > L.W + 0.6 || Math.abs(p.z) > L.H + 0.6) {
        b.setTranslation({ x: Math.max(-L.W + 2, Math.min(L.W - 2, p.x)), y: 3, z: Math.max(-L.H + 2, Math.min(L.H - 2, p.z)) }, true);
        b.setLinvel({ x: 0, y: 0, z: 0 }, true); this.rescued = (this.rescued ?? 0) + 1;
      }
    }
    this.world.step(); this.time += DT; this.refresh();
  }
  refresh() {
    const now = new Set(); this.world.forEachActiveRigidBody((b) => { const it = this.byBody.get(b.handle); if (it) { now.add(it); this.moving.add(it); } });
    for (const it of this.moving) { it.p = it.body.translation(); it.q = it.body.rotation(); } this.moving = now; // 眠った直後の物も、もう1回だけ読む
  }
  release(it) { const q = [it]; while (q.length) { const a = q.pop(); if (!a.g) continue; a.g = 0; a.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true); q.push(...a.above); } }
  swallow(it) {
    it.state = 1; it.c.setCollisionGroups(NONE);
    this.score += it.d.bonus ? 0 : it.d.pts;
    if (it.d.bonus === 'can') this.extra++; else if (it.d.bonus) this.big = 12; else this.left--;
    this.events.push({ t: it.d.bonus ? 'bonus' : 'eat', it });
    while (this.size < this.steps.length && this.score >= this.steps[this.size]) { this.size++; this.events.push({ t: 'grow', size: this.size }); }
  }
  // 今の穴に入る、いちばん近い物
  nearest() {
    let best = null, bd = 1e9;
    for (const it of this.items) if (it.state === 0 && !it.d.bonus) {
      const p = it.p, d = Math.hypot(p.x - this.hole.x, p.z - this.hole.z) + Math.max(0, p.y - it.d.half) * 0.5 + (it.d.need > this.hole.r ? 1e4 : 0);
      if (d < bd) { bd = d; best = { it, x: p.x, z: p.z, d }; }
    }
    return best;
  }
  free() { this.world.free(); }
}
const axisY = (q) => ({ x: 2 * (q.x * q.y - q.w * q.z), y: 1 - 2 * (q.x * q.x + q.z * q.z), z: 2 * (q.y * q.z + q.w * q.x) });
const yaw = (a) => ({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
const mul = (a, b) => ({ w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w });
function shape(d) {
  const C = RAPIER.ColliderDesc;
  if (d.shape === 'ball') return C.ball(d.r);
  if (d.shape === 'cyl') return C.cylinder(d.h / 2, d.r);
  if (d.shape === 'cap') return C.capsule(d.len / 2 - d.r, d.r);
  if (d.shape === 'box') return C.cuboid(d.x / 2, d.y / 2, d.z / 2);
  const p = []; for (let i = 0; i < 3; i++) for (const e of [-0.28, 0.28]) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3 + e; for (const y of [-1, 1]) p.push(Math.cos(a) * d.r, y * d.h / 2, Math.sin(a) * d.r); }
  return C.convexHull(new Float32Array(p));
}
