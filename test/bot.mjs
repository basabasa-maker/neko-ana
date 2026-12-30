// 自動プレイ。quick=迷わない最短、human=人に近い(反応の遅れ・狙いのずれ・寄り道・最高速を出し切らない)
import { Sim, DT } from '../src/sim.js';
import { rng } from '../src/levels.js';
export function play(L, kind, seed = 1, limit = 500) {
  const s = new Sim(L), R = rng(seed); let tgt = null, wait = 0, ax = 0, az = 0, still = 0, lastLeft = s.left; const grow = []; let peak = 0;
  while (s.left && s.time < limit) {
    let x, z;
    if (kind === 'quick') { const t = s.nearest(); const dx = t.x - s.hole.x, dz = t.z - s.hole.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d * 1.5); x = dx / d * k; z = dz / d * k; }
    else {
      wait -= DT; if (wait <= 0 || !tgt || tgt.state) { wait = 0.28 + R() * 0.3; const c = s.items.filter((i) => i.state === 0 && !i.d.bonus).map((i) => { const p = i.body.translation(); return { i, d: Math.hypot(p.x - s.hole.x, p.z - s.hole.z) * (0.75 + R() * 0.7) + Math.max(0, p.y - i.d.half) * 0.5 + (i.d.need > s.hole.r ? 1e4 : 0) }; }); tgt = c.reduce((a, b) => (b.d < a.d ? b : a)).i; ax = (R() - 0.5) * 0.5 * s.hole.r; az = (R() - 0.5) * 0.5 * s.hole.r; }
      if (tgt.state) { s.step(0, 0); continue; }
      const p = tgt.body.translation(), dx = p.x + ax - s.hole.x, dz = p.z + az - s.hole.z, d = Math.hypot(dx, dz) || 1, k = Math.min(0.85, d * 1.3); x = dx / d * k; z = dz / d * k;
    }
    const t0 = performance.now(); s.step(x, z); peak = Math.max(peak, performance.now() - t0); for (const e of s.events) if (e.t === 'grow') grow.push(Math.round(s.time)); s.events.length = 0;
    if (s.left !== lastLeft) { lastLeft = s.left; still = 0; } else if ((still += DT) > 40) break;
  }
  const r = { ok: s.left === 0, time: s.time, left: s.left, total: s.total, grow, peak, rescued: s.rescued ?? 0, max: s.steps.length + 1, rest: s.items.filter((i) => i.state === 0 && !i.d.bonus).map((i) => i.d.id) }; s.free(); return r;
}
