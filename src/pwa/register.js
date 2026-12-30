{
  const $ = (i) => document.getElementById(i), app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!app && (/iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))) $('add').hidden = false;
  if ('serviceWorker' in navigator) {
    let asked = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
    navigator.serviceWorker.register('sw.js').then((reg) => {
      const show = () => { if (reg.waiting && navigator.serviceWorker.controller) { $('upd').hidden = false; $('upd').onclick = () => { asked = true; reg.waiting?.postMessage('update'); }; } };
      show(); reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', show));
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
    // 使った文字の形も保存して、電波なしでも同じ見た目にする
    navigator.serviceWorker.ready.then(async (reg) => { await document.fonts.ready; setTimeout(() => reg.active.postMessage({ fonts: performance.getEntriesByType('resource').map((r) => r.name).filter((n) => n.includes('://fonts.')) }), 3000); });
  }
}
