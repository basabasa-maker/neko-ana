async (page) => {
  // 台本。lv=面、from=その面を始めてからの秒、n=コマ数(1秒30コマ)、at=完成動画での開始秒
  const CUTS = [
    { id: 'a', lv: 4, from: 30.0, n: 105, at: 0, say: '猫の穴で、<b>ぜんぶ丸のみ！</b>' },
    { id: 'b', lv: 0, from: 2.6, n: 135, at: 3.5, say: '指でなぞって動かすだけ' },
    { id: 'c', lv: 0, from: 20.2, n: 105, at: 8, say: '食べるほど<br><b>穴が大きくなる</b>' },
    { id: 'd', lv: 4, from: 11.0, n: 75, at: 11.5, say: 'かくれた<b>猫缶</b>で<br>パワーアップ' },
    { id: 'e', lv: 0, from: 34.8, n: 108, at: 14, say: '最後の1個まで食べたら<br><b>クリア！</b>' } ];
  const URL_ = 'http://localhost:8794/film.html', OUT = 'OUTDIR';
  const open = async (dsf) => { const c = await page.context().browser().newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: dsf }); const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); await p.goto(URL_); await p.waitForFunction(() => window.__neko, null, { timeout: 30000 }); await p.evaluate(() => document.fonts.load('20px "Mochiy Pop One"', '猫の穴でぜんぶ丸のみ')); return p; };
  const seek = (p, c) => p.evaluate((c) => { film.step(1 / 30); if (__neko.mode !== 'title') document.getElementById('home').click(); film.step(1 / 30); film.click(c.lv); for (let i = 0; i < Math.round(c.from * 30); i++) film.step(1 / 30); }, c);
  const shoot = async (c) => { const p = await open(2.5); await seek(p, c); await p.evaluate((s) => film.say(s), c.say);
    for (let i = 0; i < c.n; i++) { await p.evaluate(() => { film.step(1 / 30); if (__neko.mode === 'end') document.getElementById('say').hidden = true; }); await p.screenshot({ path: `${OUT}/${c.id}${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 95 }); }
    const r = await p.evaluate(() => ({ mode: __neko.mode, left: __neko.sim.left, score: __neko.sim.score })); r.errs = p.errs; await p.context().close(); return [c.id, r]; };
  const audio = async () => { const p = await open(1), chk = []; for (const c of CUTS) { await seek(p, c); await p.evaluate((c) => { film.rec(c.at); for (let i = 0; i < c.n; i++) film.step(1 / 30); film.stop(); }, c); chk.push(await p.evaluate(() => __neko.sim.left + '/' + __neko.sim.score)); if (await p.evaluate(() => __neko.mode === 'play')) await p.evaluate(() => { document.getElementById('stop').click(); document.getElementById('quit').click(); }); }
    const d = p.waitForEvent('download'); await p.evaluate(() => { film.music(); film.wav(); }); await (await d).saveAs(`${OUT}/film.wav`); await p.context().close(); return ['audio', p.errs, chk]; };
  return JSON.stringify(await Promise.all([...CUTS.map(shoot), audio()]));
}
