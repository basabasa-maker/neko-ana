// 全部の面を検査する。--tune を付けると制限時間を測り直して src/tuning.js に書く
import { writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { initPhysics, Sim } from '../src/sim.js';
import { LEVELS, plan } from '../src/levels.js';
import { ITEMS } from '../src/items.js';
import { play } from './bot.mjs';
const tune = process.argv.includes('--tune'), part = process.argv.find((a) => a.startsWith('--part='))?.slice(7), N = 5;
if (part === undefined) { // 5つに分けて同時に検査し、結果を面の順に並べる
  const rs = await Promise.all(Array.from({ length: N }, (_, k) => new Promise((done) => { let o = ''; const c = spawn(process.execPath, [process.argv[1], '--part=' + k, ...(tune ? ['--tune'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', (d) => o += d); c.on('close', (code) => done({ code, o })); })));
  const rows = rs.flatMap((r) => r.o.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l))).sort((a, b) => a.n - b.n);
  rows.forEach((r) => console.log(r.text)); const all = rows.length === LEVELS.length;
  if (tune && all) writeFileSync('src/tuning.js', '// npm run tune が書く。面ごとの制限時間(秒)\nexport default ' + JSON.stringify(rows.map((r) => ({ time: r.time }))) + ';\n');
  if (!all) console.log('検査が途中で落ちました'); process.exit(all && rows.every((r) => r.ok) ? 0 : 1);
}
await initPhysics();
for (const L of LEVELS) {
  if (L.n % N !== +part) continue;
  const s = new Sim(L), by = {}, bonus = []; s.items.forEach((i) => i.d.bonus ? bonus.push(i.d.id) : by[i.d.id] = (by[i.d.id] ?? 0) + 1);
  const y0 = s.items.map((i) => i.body.translation()); s.items.forEach((i) => i.body.wakeUp()); for (let i = 0; i < 120; i++) s.world.step();
  const moved = s.items.filter((it, i) => { const p = it.body.translation(); return Math.hypot(p.x - y0[i].x, p.y - y0[i].y, p.z - y0[i].z) > 0.3; }).length; s.free();
  const q = play(L, 'quick'), hs = [1, 2, 3].map((k) => play(L, 'human', k)), human = hs.map((h) => h.time).sort((a, b) => a - b)[1];
  const time = tune ? Math.max(60, Math.ceil(human * plan(L.n).slack / 5) * 5) : L.time;
  const kinds = Object.keys(by).length, ok = q.ok && hs.every((h) => h.ok) && human < time && kinds <= 14 && bonus.includes('can');
  const text = (`${ok ? 'OK' : 'NG'} ${String(L.n + 1).padStart(2)}面${L.boss ? '★' : ' '} 難度${L.d.toFixed(2)} ${q.total}個${kinds}種 最短${q.time.toFixed(0)} 人${human.toFixed(0)} 制限${time}秒 余裕x${(time / human).toFixed(2)} 成長[${q.grow}] おやつ[${bonus}] 崩れ${moved}` + (ok ? '' : ` 残り${[...q.rest, ...hs.flatMap((h) => h.rest)].slice(0, 8)}`));
  console.log(JSON.stringify({ n: L.n, ok, time, text }));
}
