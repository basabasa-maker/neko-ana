// 派手版の撮影。OUTDIR を置き換えて Playwright で実行する(dist を8794番で配信しておく)
async (page) => {
  const OUT = 'OUTDIR', b = page.context().browser(), BASE = 'http://localhost:8794/';
  const CSS = `#ov{position:fixed;inset:0;z-index:99;pointer-events:none;font-family:"Mochiy Pop One";color:#fff;text-align:center;paint-order:stroke fill;-webkit-text-stroke:7px #241a33}
#ov div{position:absolute;left:0;right:0;white-space:nowrap}#xcnt{top:64px;font-size:52px;color:#ffe45c}#xcnt small{font-size:21px;color:#fff;display:block}#xlv{top:200px;font-size:34px}#xsay{top:560px;font-size:36px;line-height:1.35}#xtag{bottom:14px;font-size:11px;-webkit-text-stroke:3px #241a33}#xfl{inset:0;background:#fff;top:0;bottom:0}`;
  const open = async (path) => { const c = await b.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 }), p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); await p.goto(BASE + path); return p; };
  const overlay = async (p) => { await p.addStyleTag({ url: 'https://fonts.googleapis.com/css2?family=Mochiy+Pop+One&display=block' }); await p.addStyleTag({ content: CSS }); await p.evaluate(async () => { const o = document.createElement('div'); o.id = 'ov'; o.innerHTML = '<div id="xfl" style="opacity:0;-webkit-text-stroke:0"></div><div id="xcnt"></div><div id="xlv"></div><div id="xsay"></div><div id="xtag"></div>'; document.body.append(o); await document.fonts.load('30px "Mochiy Pop One"', '丸のみ個くじらまで魚肉果物大海原開発中の映像最初はちいさい穴！Lv.0123456789,');
    window.ov = (s) => { const $ = (i) => document.getElementById(i); $('xcnt').innerHTML = s.cnt == null ? '' : '<small>丸のみ</small>' + s.cnt.toLocaleString() + '個'; $('xlv').textContent = s.lv || ''; $('xsay').innerHTML = s.say || ''; $('xsay').style.transform = 'scale(' + (s.pop ?? 1) + ')'; $('xtag').textContent = s.tag || ''; $('xfl').style.opacity = s.flash || 0; }; }); };
  const pad = (i) => String(i).padStart(4, '0'), shot = (p, i) => p.screenshot({ path: `${OUT}/${pad(i)}.jpg`, type: 'jpeg', quality: 93 }), pop = (s) => s < 0.3 ? 1 + (0.3 - s) * 2 : 1;
  const ease = (u) => u * u * (3 - 2 * u), stats = [];
  // n=面、from=動画の開始コマ、len=コマ数、time=(秒)→面の中の時刻、zoom=(秒)→寄り(小さいほど近い)
  const scene = async (n, from, len, time, say, zoom) => { const p = await open('lab/show.html?t=0&n=' + n); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 60000 }); await overlay(p); const name = await p.evaluate(() => show.name), eaten = [];
    await p.addStyleTag({ content: '#xnow{top:612px;display:flex;justify-content:center;gap:8px}#xnow span{width:122px;padding:4px 0 6px;border-radius:18px;background:#fff7ea;color:#2a2533;font-size:14px;-webkit-text-stroke:0;box-shadow:0 5px 0 #0003}#xnow img{display:block;width:78px;height:78px;margin:0 auto}#ov #xsay{top:250px;font-size:30px}' });
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'xnow'; document.getElementById('ov').append(d); window.seen = {}; window.chips = (now, f) => { for (const k in now) { const o = (seen[k] ??= { n: 0, at: -99, since: f }); if (f - o.at > 20) o.since = f; o.n = now[k]; o.at = f; }
      // 出した札はしばらく残して、ちらつかせない
      const top = Object.keys(seen).filter((k) => f - seen[k].at <= 24).sort((a, b) => seen[b].n - seen[a].n).slice(0, 3).sort((a, b) => seen[a].since - seen[b].since || a.localeCompare(b)), html = top.map((k) => '<span><img src="' + show.cards[k].icon + '">' + show.cards[k].name + '</span>').join(''); const e = document.getElementById('xnow'); if (e.dataset.k !== top.join()) { e.dataset.k = top.join(); e.innerHTML = html; } }; });
    for (let f = 0; f < len; f++) { const s = f / 30, t = time(s), far = s < 1 ? 0.6 * (1 - ease(s)) : 0;
      const r = await p.evaluate(([t, far, z, f, o]) => { const r = show.at(t, { far, zoom: z }); ov({ ...o, cnt: r.eaten }); chips(r.now, f); return r.eaten; }, [t, far, zoom(s), f, { lv: 'Lv.' + n + ' ' + name, tag: '開発中の映像', flash: Math.max(0, 1 - s * 7), say: say(s), pop: pop(n === 100 && s > 5 ? s - 5.2 : s) }]); eaten.push(r); await shot(p, from + f); }
    stats.push({ n, from, eaten, errs: p.errs }); await p.context().close(); };
  // Lv.1 は本物のゲームを自動で遊ばせる
  const first = async () => { const p = await open('film.html'); await p.waitForFunction(() => window.__neko, null, { timeout: 30000 }); await p.evaluate(() => { film.step(1 / 30); film.click(0); for (let i = 0; i < 80; i++) film.step(1 / 30); }); await overlay(p);
    for (let f = 0; f < 90; f++) { await p.evaluate((o) => { film.step(1 / 30); ov(o); }, { say: '最初は<br>ちいさい穴…', pop: pop(f / 30), lv: '', flash: 0 }); await shot(p, f); } stats.push({ n: 1, from: 0, errs: p.errs }); await p.context().close(); };
  const walk = (s) => 2.4 + s * 1.15, near = () => 0.7, hold = (a, b, words) => (s) => s > a && s < b ? words : '';
  await Promise.all([first(),
    scene(70, 90, 150, walk, hold(0.4, 2.4, '魚の塔を丸のみ！'), near),
    scene(80, 240, 150, walk, hold(0.4, 2.4, 'お肉の宮殿も！'), near),
    scene(90, 390, 150, walk, hold(0.4, 2.4, '果物の神殿も！'), near)]);
  await scene(100, 540, 270, (s) => s < 5 ? 4 + s * 1.2 : 10 + (s - 5) * 0.8, (s) => s > 0.4 && s < 3 ? 'その先には…' : s > 5.2 ? 'くじらまで<br>丸のみ！！' : '', (s) => s < 4 ? 0.75 : 0.75 + 0.25 * ease(Math.min(1, s - 4)));
  const e = await open('film.html'); await e.setContent((await (await e.request.get(BASE + 'end.html')).text()), { waitUntil: 'networkidle' }); await e.evaluate(async () => { await document.fonts.ready; for (const a of document.getAnimations()) a.pause(); });
  for (let f = 0; f < 90; f++) { await e.evaluate((ms) => { for (const a of document.getAnimations()) a.currentTime = ms; }, f * 1000 / 30); await shot(e, 810 + f); }
  await e.context().close();
  return JSON.stringify(stats.map((s) => ({ n: s.n, errs: s.errs, last: s.eaten?.at(-1) })));
}
