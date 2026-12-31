// 使う前に OUTDIR を dist の絶対パスに変え、dist を8794番で配信してPlaywrightで実行する
async (page) => { // 面を開いて、始まりと、育った後の画面を撮る
  const out = [], b = page.context().browser(), S = [21, 27, 42, 53, 65, 80, 90, 100];
  await Promise.all([0, 1].map(async (w) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }), p = await c.newPage(); p.on('pageerror', (e) => out.push(e.message));
    await p.goto('http://localhost:8794/'); await p.waitForFunction(() => window.__neko, null, { timeout: 60000 });
    for (const n of S.filter((_, i) => i % 2 === w)) { const t = await p.evaluate((n) => { const t = performance.now(); document.querySelector(`#list button[data-n="${n - 1}"]`).click(); return performance.now() - t; }, n);
      await p.waitForTimeout(500); await p.evaluate(() => { document.getElementById('card').hidden = true; document.getElementById('hint').hidden = true; }); await p.screenshot({ path: `OUTDIR/lab/L${n}a.png` });
      await p.evaluate(() => { const s = window.__neko.sim; s.size = s.steps.length - 2; s.score = s.steps[s.size - 1]; }); await p.waitForTimeout(5500); await p.keyboard.down('ArrowUp'); await p.waitForTimeout(1200); await p.keyboard.up('ArrowUp'); await p.screenshot({ path: `OUTDIR/lab/L${n}b.png` });
      const i = await p.evaluate(() => window.__neko.info); out.push(`${n}: 読込${t | 0}ms 三角${i.tri} 1コマ${i.ms.toFixed(1)}ms`); await p.evaluate(() => { document.getElementById('stop').click(); document.getElementById('quit').click(); }); }
    await c.close(); })); return out; }
