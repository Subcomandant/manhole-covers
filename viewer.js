/* Full-screen browsing: swipe on a phone, arrows on a computer. */
const VIEWER = (() => {
  const e = SITE.esc; let box, strip, items = [], at = 0, from;
  const build = () => {
    box = document.createElement('div'); box.className = 'viewer'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', T('Photograph'));
    const b = (c, l, d) => `<button type="button" class="${c}" aria-label="${T(l)}"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.5"/></svg></button>`;
    box.innerHTML = `<div class="strip" tabindex="-1"></div>${b('shut', 'Close', 'M5 5l14 14M19 5L5 19')}${b('prev', 'Previous', 'M15 4l-8 8 8 8')}${b('next', 'Next', 'M9 4l8 8-8 8')}`;
    document.body.append(box); strip = box.firstElementChild;
    box.querySelector('.shut').onclick = close; box.querySelector('.prev').onclick = () => go(at - 1); box.querySelector('.next').onclick = () => go(at + 1);
    strip.addEventListener('scroll', () => { const n = Math.round(strip.scrollLeft / strip.clientWidth); if (n !== at && items[n]) { at = n; near(); } }, { passive: true });
    addEventListener('resize', () => { if (!box.hidden) strip.scrollTo({ left: at * strip.clientWidth, behavior: 'instant' }); });
    addEventListener('popstate', () => { if (!box.hidden) hide(); });
    document.addEventListener('keydown', ev => {
      if (box.hidden) return;
      if (ev.key === 'Escape') close(); else if (ev.key === 'ArrowLeft') go(at - 1); else if (ev.key === 'ArrowRight') go(at + 1);
      else if (ev.key === 'Tab') { const f = [...box.querySelectorAll('button:not([hidden])'), ...strip.children[at].querySelectorAll('a')], i = f.indexOf(document.activeElement); ev.preventDefault(); f[(i + (ev.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
    });
  };
  // Only the photographs next to the open one are loaded.
  const near = () => {
    for (let i = at - 1; i <= at + 2; i++) { const im = strip.children[i]?.querySelector('figure > img') || strip.children[i]?.firstChild; if (im?.dataset && !im.src) im.src = im.dataset.src; }
    box.querySelector('.prev').hidden = at === 0; box.querySelector('.next').hidden = at === items.length - 1;
  };
  const go = n => { if (items[n]) strip.scrollTo({ left: n * strip.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); };
  const hide = () => { box.hidden = true; document.documentElement.classList.remove('still'); from?.focus(); };
  const close = () => { if (history.state?.viewer) history.back(); else hide(); };
  const open = (list, n, link) => {
    if (!box) build(); items = list; at = n; from = link;
    strip.innerHTML = list.map(o => `<figure><img data-src="${e(SITE.photo(o.photo_path))}" style="background-image:url('${e(SITE.photo(o.thumb_path))}')" alt="${e(o.title)}"><figcaption><strong>${e(o.title)}</strong><span>${e(SITE.place(o))}${o.likes ? `. ${SITE.count(o.likes)}` : ''}</span>${SITE.by(o)}<a class="btn" href="/photo.html?id=${e(o.id)}">${T('Details')}</a></figcaption></figure>`).join('');
    AVATAR.fill(strip); strip.querySelectorAll('figure > img').forEach(i => { i.onload = () => { i.style.backgroundImage = 'none'; }; });
    box.hidden = false; document.documentElement.classList.add('still'); strip.scrollTo({ left: n * strip.clientWidth, behavior: 'instant' }); near(); box.querySelector('.shut').focus({ preventScroll: true });
    history.pushState({ viewer: true }, '');
  };
  const attach = (grid, list) => { AVATAR.fill(grid); grid.onclick = ev => { const a = ev.target.closest('a[data-id]'); if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return; const n = list.findIndex(o => o.id === a.dataset.id); if (n < 0) return; ev.preventDefault(); open(list, n, a); }; };
  return { attach };
})();
