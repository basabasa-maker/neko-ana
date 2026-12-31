// 全部の面を検査する。--tune を付けると制限時間を測り直して src/tuning.js に書く。--only=5,20 で面をしぼる。--part=1/8 で全体を8つに分けた1つ目だけ。--fast は最短の1回だけ
import { writeFileSync } from 'node:fs'; import { spawn } from 'node:child_process'; import { cpus } from 'node:os';
import { initPhysics, Sim } from '../src/sim.js'; import { LEVELS, plan } from '../src/levels.js'; import { play } from './bot.mjs';
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1], tune = process.argv.includes('--tune'), fast = process.argv.includes('--fast'), part = arg('part')?.split('/').map(Number), only = part ? LEVELS.filter((L) => L.n % part[1] === part[0] - 1).map((L) => L.n) : arg('only')?.split(',').map((x) => x - 1);
const RUNS = fast ? [0] : [0, 1, 2, 3], tasks = LEVELS.filter((L) => !only || only.includes(L.n)).flatMap((L) => RUNS.map((k) => [L.n, k])).sort((a, b) => b[0] - a[0]); // 重い面から
if (!arg('task')) { // 仕事を小さく分け、空いた所へ順に渡す
  const out = {}, N = process.env.CI ? cpus().length : Math.max(2, cpus().length - 2); let next = 0;
  const run = () => new Promise((done) => { const go = () => { if (next >= tasks.length) return done(); const [n, k] = tasks[next++]; let o = '', e = ''; const c = spawn(process.execPath, [process.argv[1], `--task=${n}/${k}`]); c.stdout.on('data', (d) => o += d); c.stderr.on('data', (d) => e += d);
    c.on('close', () => { const l = o.split('\n').find((q) => q.startsWith('{')); if (l) (out[n] ??= [])[k] = JSON.parse(l); else console.log(`${n + 1}面 途中で落ちた`, e.split('\n').filter((q) => !q.includes('certificate')).join(' ').slice(0, 300)); go(); }); }; go(); });
  await Promise.all(Array.from({ length: N }, run)); let good = true; const times = [];
  for (const L of LEVELS) { if (only && !only.includes(L.n)) continue; const r = out[L.n] ?? [], q = r[0], hs = r.slice(1).filter(Boolean), full = q && hs.length === RUNS.length - 1; if (!full) { good = false; console.log(`NG ${L.n + 1}面 結果なし`); continue; }
    const human = hs.length ? hs.map((h) => h.time).sort((a, b) => a - b)[1] : q.time, time = tune ? Math.max(60, Math.ceil(human * plan(L.n).slack / 5) * 5) : L.time; times[L.n] = { time };
    const ok = q.ok && hs.every((h) => h.ok) && (fast || human < time) && q.kinds <= (L.n === 99 ? 24 : 18) && q.bonus.includes('can'); good &&= ok;
    console.log(`${ok ? 'OK' : 'NG'} ${String(L.n + 1).padStart(2)}面${L.boss ? '★' : ' '} 難度${L.d.toFixed(2)} ${q.total}個${q.kinds}種 最短${q.time.toFixed(0)} 人${human.toFixed(0)} 制限${time}秒 余裕x${(time / human).toFixed(2)} 成長[${q.grow}] おやつ[${q.bonus}] 1コマ平均${q.ms.toFixed(1)}/最大${q.peak.toFixed(0)}ms` + (ok ? '' : ` 残り${r.flatMap((h) => h.rest).slice(0, 8)}`)); }
  if (tune && good && !only) writeFileSync('src/tuning.js', '// npm run tune が書く。面ごとの制限時間(秒)\nexport default ' + JSON.stringify(times) + ';\n');
  process.exit(good ? 0 : 1);
}
const [n, k] = arg('task').split('/').map(Number); await initPhysics(); const L = LEVELS[n], s = new Sim(L), by = new Set(), bonus = []; s.items.forEach((i) => i.d.bonus ? bonus.push(i.d.id) : by.add(i.d.id)); s.free();
const t0 = performance.now(), r = play(L, k ? 'human' : 'quick', k || 1, 1200); r.ms = (performance.now() - t0) / (r.time * 60); console.log(JSON.stringify({ ...r, rest: r.rest.slice(0, 8), kinds: by.size, bonus }));
