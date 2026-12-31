// おやつ・お助けの効き目を確かめる
import { initPhysics, Sim } from '../src/sim.js'; import { LEVELS } from '../src/levels.js'; import { RADII } from '../src/items.js'; import assert from 'node:assert';
await initPhysics(); const [part, parts] = (process.argv.find((a) => a.startsWith('--part='))?.slice(7) ?? '1/1').split('/').map(Number);
const go = (s, get, max = 30) => { const t0 = s.time; while (get() && s.time - t0 < max) { const p = get().body.translation(), x = p.x - s.hole.x, z = p.z - s.hole.z, d = Math.hypot(x, z) || 1, k = Math.min(1, d * 1.5); s.step(x / d * k, z / d * k); } };
let n = 0; for (const L of LEVELS.filter((L) => L.n % parts === part - 1)) for (const kind of L.n ? ['can', 'stick'] : ['can']) {
  const s = new Sim(L); const it = s.items.find((i) => i.d.bonus === kind); assert(it, `${L.n + 1}面に${kind}が無い`);
  const before = s.level2, base = s.size; s.big = 99; go(s, () => (it.state === 0 ? it : null)); assert(it.state, `${L.n + 1}面の${kind}が取れない`);
  if (kind === 'can') { s.big = 0; assert(s.extra >= 1); assert.equal(s.level2, Math.min(RADII.length - 1, s.size + s.extra)); } else { assert(s.big > 0 && s.big <= 12); for (let i = 0; i < 60 * 14; i++) s.step(0, 0); assert.equal(s.big, 0); assert.equal(s.level2, Math.min(RADII.length - 1, s.size + s.extra)); assert(Math.abs(s.hole.r - RADII[s.level2]) < 1e-6); } s.free(); n++; }
const eaten = [0, 8].map((m) => { const s = new Sim(LEVELS[1]); s.magnet = m; for (let i = 0; i < 180; i++) s.step(0, -0.3); const e = s.total - s.left; s.free(); return e; }); assert(eaten[1] > eaten[0] * 1.5, eaten.join());
console.log(`OK おやつ${n}個すべて取れて効く。吸いよせ ${eaten[0]}→${eaten[1]}個`);
