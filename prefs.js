/* Language and theme. Loaded first, so the page is drawn right the first time. */
(() => {
  const LANGS = ['en', 'pl', 'uk', 'ru', 'lt', 'de', 'it', 'es', 'zh', 'ja'], el = document.documentElement;
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const asked = new URLSearchParams(location.search).get('lang');
  if (LANGS.includes(asked)) set('lang', asked);
  const lang = LANGS.includes(asked) ? asked : LANGS.includes(get('lang')) ? get('lang') : 'en';
  el.lang = lang === 'zh' ? 'zh-Hans' : lang; window.LANG = lang; window.DICT = {};
  if (lang !== 'en') { el.classList.add('wait'); setTimeout(() => el.classList.remove('wait'), 2500); document.write(`<script src="/lang-${lang}.js"><\/script>`); }
  const device = matchMedia('(prefers-color-scheme: dark)'), theme = () => ['dark', 'light'].includes(get('theme')) ? get('theme') : device.matches ? 'dark' : 'light';
  const paint = () => { el.dataset.theme = theme(); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = theme() === 'dark' ? '#122325' : '#f3f7f5'; const b = document.getElementById('theme'); if (b) { const t = T(theme() === 'dark' ? 'Light theme' : 'Dark theme'); b.setAttribute('aria-label', t); b.title = t; } };
  window.T = (s, v = {}) => { const t = DICT[s]; return (typeof t === 'string' ? t : s).replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m); };
  T.likes = n => { const f = DICT['{n} likes'] || { one: '{n} like', other: '{n} likes' }; return (f[new Intl.PluralRules(lang).select(n)] || f.other).replace('{n}', n); };
  paint(); device.addEventListener('change', paint);
  const tidy = s => s.replace(/\s+/g, ' ').trim();
  const walk = n => {
    if (n.nodeType === 3) { const k = tidy(n.data); if (k && typeof DICT[k] === 'string') n.data = n.data.replace(n.data.trim(), DICT[k]); return; }
    if (n.nodeType !== 1 || ['SCRIPT', 'STYLE', 'TEXTAREA'].includes(n.tagName) ) return;
    for (const a of ['aria-label', 'alt', 'title']) { const v = n.getAttribute(a); if (v && typeof DICT[v] === 'string') n.setAttribute(a, DICT[v]); }
    if (n.id === 'lang') return;
    if (n.children.length) { const k = tidy(n.innerHTML); if (typeof DICT[k] === 'string') { n.innerHTML = DICT[k]; return; } }
    n.childNodes.forEach(walk);
  };
  // Called once the page body is there, before the page's own scripts.
  window.ready = () => {
    if (lang !== 'en') { document.title = document.title.split(' | ').map(p => typeof DICT[p] === 'string' ? DICT[p] : p).join(' | '); walk(document.body); }
    const s = document.getElementById('lang'), b = document.getElementById('theme');
    if (s) { s.value = lang; s.onchange = () => { set('lang', s.value); const u = new URL(location.href); u.searchParams.delete('lang'); if (u.href === location.href) location.reload(); else location.replace(u); }; }
    if (b) b.onclick = () => { set('theme', theme() === 'dark' ? 'light' : 'dark'); paint(); };
    paint(); el.classList.remove('wait');
  };
})();
