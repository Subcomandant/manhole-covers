/* Full-screen browsing: swipe on a phone, arrows on a computer. */
const VIEWER = (() => {
  const e = SITE.esc; let box, strip, lay, stack = [], items = [], at = 0, from, mine = new Set(), born = 0;
  const build = () => {
    box = document.createElement('div'); box.className = 'viewer'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', T('Photograph'));
    const b = (c, l, d) => `<button type="button" class="${c}" aria-label="${T(l)}"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.5"/></svg></button>`;
    box.innerHTML = `<div class="strip" tabindex="-1"></div><div class="lay" hidden></div>${b('shut', 'Close', 'M5 5l14 14M19 5L5 19')}${b('prev', 'Previous', 'M15 4l-8 8 8 8')}${b('next', 'Next', 'M9 4l8 8-8 8')}`;
    document.body.append(box); strip = box.firstElementChild; lay = strip.nextElementSibling; lay.onclick = ev => { const b = ev.target.closest('[data-n]'); if (b) { const top = stack[stack.length - 1]; top.n = +b.dataset.n; open(top.list, top.n, from); } };
    box.querySelector('.shut').onclick = close; box.querySelector('.prev').onclick = () => go(at - 1); box.querySelector('.next').onclick = () => go(at + 1);
    strip.addEventListener('scroll', () => { const n = Math.round(strip.scrollLeft / strip.clientWidth); if (lay.hidden && n !== at && items[n]) { at = n; stack[stack.length - 1].n = n; near(); } }, { passive: true });
    strip.addEventListener('click', ev => { const h = ev.target.closest('.heart'); if (h) like(at, h.getAttribute('aria-pressed') !== 'true'); if (ev.target.closest('.give')) { const o = items[at], n = at; SITE.share(o.title, SITE.page(o.id), `/photo.html?id=${o.id}`, t => say(n, t)); } const s = ev.target.closest('[data-sim]'); if (s) group(s.dataset.sim).then(l => { if (l) spread(l, from, true); }).catch(() => {}); });
    // Opened by the first tap of two, the second already lands on the photograph and counts.
    let t = 0, x = 0, y = 0; strip.addEventListener('click', ev => { if (!ev.target.matches('figure > img')) return; const now = performance.now(), pair = now - t < 350 && Math.hypot(ev.clientX - x, ev.clientY - y) < 40; if (pair || now - born < 350) { t = 0; like(at, true); } else { t = now; x = ev.clientX; y = ev.clientY; } });
    addEventListener('resize', () => { if (!box.hidden) strip.scrollTo({ left: at * strip.clientWidth, behavior: 'instant' }); });
    addEventListener('popstate', () => { if (box.hidden) return; stack.pop(); const top = stack[stack.length - 1]; if (top) draw(top); else hide(); });
    document.addEventListener('keydown', ev => {
      if (box.hidden) return;
      if (ev.key === 'Escape') close(); else if (!lay.hidden) { if (ev.key === 'Tab') { const f = [box.querySelector('.shut'), ...lay.querySelectorAll('button')], i = f.indexOf(document.activeElement); ev.preventDefault(); f[(i + (ev.shiftKey ? f.length - 1 : 1)) % f.length].focus(); } } else if (ev.key === 'ArrowLeft') go(at - 1); else if (ev.key === 'ArrowRight') go(at + 1);
      else if (ev.key === 'Tab') { const f = [...box.querySelectorAll(':scope > button:not([hidden])'), ...strip.children[at].querySelectorAll('button'), ...strip.children[at].querySelectorAll('a')], i = f.indexOf(document.activeElement); ev.preventDefault(); f[(i + (ev.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
    });
  };
  // Only the photographs next to the open one are loaded.
  const near = () => {
    for (let i = at - 1; i <= at + 2; i++) { const im = strip.children[i]?.querySelector('figure > img') || strip.children[i]?.firstChild; if (im?.dataset && !im.src) im.src = im.dataset.src; }
    box.querySelector('.prev').hidden = at === 0; box.querySelector('.next').hidden = at === items.length - 1;
  };
  const go = n => { if (items[n]) strip.scrollTo({ left: n * strip.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); };
  const hide = () => { box.hidden = true; stack = []; document.documentElement.classList.remove('still'); from?.focus(); };
  const close = () => { if (history.state?.viewer) history.back(); else hide(); };
  // Every layer is a step of the browser's history, so Back always undoes the last one.
  const open = (list, n, link) => { push({ list, n }, link); born = performance.now(); };
  const spread = (list, link, own) => push({ list, n: 0, lay: true, own }, link);
  const push = (layer, link) => { if (!box) build(); if (box.hidden) { stack = []; from = link; } stack.push(layer); history.pushState({ viewer: stack.length }, ''); draw(layer); };
  const draw = layer => {
    items = layer.list; SITE.trail(items); box.hidden = false; document.documentElement.classList.add('still'); lay.hidden = !layer.lay; strip.hidden = !!layer.lay;
    if (!layer.lay) { one(items, layer.n); return; }
    box.querySelector('.prev').hidden = box.querySelector('.next').hidden = true;
    lay.innerHTML = `<h2>${T('Look-alikes')}</h2><p>${T('Tap any of them to open it large.')}</p><div>${items.map((o, i) => `<button type="button" data-n="${i}"${layer.own && !i ? ' class="own"' : ''}><img src="${e(SITE.photo(o.thumb_path))}" alt="${e(o.title)}"><strong>${e(SITE.place(o))}</strong><span>${layer.own && !i ? T('This cover') : e(o.title)}</span></button>`).join('')}</div>`;
    lay.scrollTop = 0; (layer.n ? lay.querySelector(`[data-n="${layer.n}"]`) : box.querySelector('.shut')).focus();
  };
  const one = (list, n) => {
    at = n;
    strip.innerHTML = list.map(o => `<figure><img data-src="${e(SITE.photo(o.photo_path))}" style="background-image:url('${e(SITE.photo(o.thumb_path))}')" alt="${e(o.title)}"><figcaption><strong>${e(o.title)}</strong><span>${e(SITE.place(o))}</span>${SITE.by(o)}<button class="sim" type="button" data-sim="${e(o.id)}" hidden></button><div class="acts"><button class="heart" type="button"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="${LIKES.HEART}" stroke="currentColor" stroke-width="2"/></svg><b></b></button><a class="btn" href="${SITE.page(o.id)}">${T('Details')}</a><button class="btn line give" type="button">${T('Share')}</button></div><p class="say" role="status"></p></figcaption></figure>`).join('');
    AVATAR.fill(strip); sims(strip).catch(() => {}); strip.querySelectorAll('figure > img').forEach(i => { i.onload = () => { i.style.backgroundImage = 'none'; }; });
    strip.scrollTo({ left: n * strip.clientWidth, behavior: 'instant' }); near(); box.querySelector('.shut').focus({ preventScroll: true });
    hearts(); LIKES.load().then(s => { mine = s; hearts(); }).catch(() => {});
    let tip = true; try { tip = !localStorage.getItem('two-taps'); } catch {} if (tip) say(at, T('Tap the photograph twice to like it.'));
  };
  const say = (n, t) => { const p = strip.children[n].querySelector('.say'); p.textContent = t; return p; };
  const hearts = () => items.forEach((o, i) => { const h = strip.children[i]?.querySelector('.heart'), on = mine.has(o.id); if (!h) return; h.setAttribute('aria-pressed', on); h.setAttribute('aria-label', `${T(on ? 'Liked' : 'Like')}${o.likes ? `, ${SITE.count(o.likes)}` : ''}`); h.querySelector('b').textContent = o.likes || ''; });
  // Two taps only ever add a like; the heart button also takes it back.
  const like = async (n, on) => {
    const o = items[n], list = items;
    if (!LIKES.inside()) { const p = say(n, `${T('Sign in, so that each person’s like counts once.')} `), b = document.createElement('button'); b.type = 'button'; b.className = 'plain'; b.textContent = T('Sign in'); b.onclick = () => LIKES.enter(o); p.append(b); return; }
    if (on) LIKES.pop(strip.children[n]); say(n, ''); try { localStorage.setItem('two-taps', 1); } catch {}
    try { await LIKES.set(o, on); mine = await LIKES.load(); } catch { if (list === items) say(n, T('Your like was not saved. Try again.')); } if (list === items) hearts();
  };
  // Covers of the same or a close design, to compare side by side: the photograph first, then its look-alikes.
  let every; const group = async id => { const m = await SITE.alike(), all = await (every ||= SITE.finds('manhole').catch(x => { every = null; throw x; })), by = new Map(all.map(o => [o.id, o])), l = [id, ...(m.get(id) || []).map(x => x.id)].map(x => by.get(x)).filter(Boolean); return l.length > 1 ? l : null; };
  const sims = async root => { const m = await SITE.alike(); root.querySelectorAll('[data-sim]').forEach(b => { const n = m.get(b.dataset.sim)?.length; if (n) { b.textContent = SITE.simlabel(n); b.hidden = false; } }); };
  const attach = (grid, list) => { AVATAR.fill(grid); sims(grid).catch(() => {}); grid.onclick = async ev => { const s = ev.target.closest('[data-sim]'); if (s) { try { const l = await group(s.dataset.sim); if (l) spread(l, s, true); } catch {} return; } const a = ev.target.closest('a[data-id]'); if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return; const n = list.findIndex(o => o.id === a.dataset.id); if (n < 0) return; ev.preventDefault(); open(list, n, a); }; };
  return { attach, open, spread };
})();
