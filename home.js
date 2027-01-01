{ const i = document.getElementById('snapfile'), name = document.querySelector('#snap span');
  if (i) {
    const keep = async r => { name.textContent = T('Opening the photograph…'); try { await SITE.snap(r); } catch {} };
    i.addEventListener('click', async ev => { if (!CAMERA.able()) return; ev.preventDefault(); const r = await CAMERA.open('round', true); if (r) { await keep(r); location.replace('/add.html'); } });
    i.addEventListener('change', async () => { if (i.files[0]) { await keep({ f: i.files[0] }); location.href = '/add.html'; } });
    addEventListener('pageshow', ev => { if (ev.persisted) name.textContent = T('Take a photo'); });
  }
}
(async () => {
  const grid = document.getElementById('grid'), empty = document.getElementById('empty'), bar = document.querySelector('.tiles');
  const size = v => { grid.classList.toggle('small', v === 'small'); bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tiles === v)); };
  let kept; try { kept = localStorage.getItem('tiles'); } catch {}
  size(kept === 'small' ? 'small' : 'large');
  bar.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; size(b.dataset.tiles); try { localStorage.setItem('tiles', b.dataset.tiles); } catch {} });
  try {
    const items = await SITE.finds(grid.dataset.kind), tally = document.getElementById('tally');
    if (tally && items.length) { [items.length, new Set(items.map(SITE.town)).size, new Set(items.map(o => SITE.land.code(o.country) || o.country)).size].forEach((n, i) => { tally.querySelectorAll('dd')[i].textContent = n.toLocaleString(LANG); }); tally.classList.add('on'); }
    if (!items.length) return;
    empty.remove(); bar.hidden = false;
    grid.innerHTML = items.map(o => SITE.card(o)).join('');
    VIEWER.attach(grid, items);
    const grown = document.getElementById('grown'); if (!grown) return;
    const base = new Set([...document.querySelectorAll('.words tbody:first-of-type a')].map(a => a.textContent.trim().toLowerCase())), words = new Map(), e = SITE.esc;
    for (const o of items) { const k = (o.word || '').trim().toLowerCase(); if (!k || base.has(k)) continue; const w = words.get(k) || { word: o.word.trim(), lands: new Set(), use: '' }; w.lands.add(SITE.land.show(o.country)); w.use ||= SITE.USES[o.purpose] || ''; words.set(k, w); }
    grown.innerHTML = [...words.values()].slice(0, 40).map(w => `<tr><th scope="row"><a href="/map.html?word=${encodeURIComponent(w.word)}">${e(w.word)}</a></th><td>${e([...w.lands].join(', '))}</td><td>${w.use ? T(w.use) : ''}</td></tr>`).join('');
    const fig = document.getElementById('sample'), told = items.filter(o => o.word && SITE.USES[o.purpose]); let last;
    if (fig && told.length) {
      const show = () => {
        const pool = told.length > 1 ? told.filter(o => o !== last) : told, o = last = pool[Math.floor(Math.random() * pool.length)], a = fig.querySelector('a');
        a.href = SITE.page(o.id); a.onclick = ev => { if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); VIEWER.open([o], 0, a); };
        a.firstChild.src = SITE.photo(o.thumb_path); a.firstChild.alt = `${o.title}, ${SITE.place(o)}`; fig.querySelector('strong').textContent = o.word; fig.querySelector('span').textContent = T(SITE.USES[o.purpose]); fig.querySelector('small').textContent = SITE.place(o);
      };
      fig.querySelector('button').onclick = show; fig.querySelector('button').hidden = told.length < 2; show(); fig.hidden = false;
    }
  } catch { empty.textContent = T('The photographs did not load. Reload the page to try again.'); }
})();
