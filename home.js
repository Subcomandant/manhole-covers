(async () => {
  const grid = document.getElementById('grid'), empty = document.getElementById('empty'), bar = document.querySelector('.tiles');
  const size = v => { grid.classList.toggle('small', v === 'small'); bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tiles === v)); };
  let kept; try { kept = localStorage.getItem('tiles'); } catch {}
  size(kept === 'small' ? 'small' : 'large');
  bar.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; size(b.dataset.tiles); try { localStorage.setItem('tiles', b.dataset.tiles); } catch {} });
  try {
    const items = await SITE.finds(grid.dataset.kind);
    if (!items.length) return;
    empty.remove(); bar.hidden = false;
    grid.innerHTML = items.map(o => SITE.card(o)).join('');
    VIEWER.attach(grid, items);
    const grown = document.getElementById('grown'); if (!grown) return;
    const base = new Set([...document.querySelectorAll('.words tbody:first-of-type a')].map(a => a.textContent.trim().toLowerCase())), words = new Map(), e = SITE.esc;
    for (const o of items) { const k = (o.word || '').trim().toLowerCase(); if (!k || base.has(k)) continue; const w = words.get(k) || { word: o.word.trim(), lands: new Set(), use: '' }; w.lands.add(SITE.land.show(o.country)); w.use ||= SITE.USES[o.purpose] || ''; words.set(k, w); }
    grown.innerHTML = [...words.values()].slice(0, 40).map(w => `<tr><th scope="row"><a href="/map.html?word=${encodeURIComponent(w.word)}">${e(w.word)}</a></th><td>${e([...w.lands].join(', '))}</td><td>${w.use ? T(w.use) : ''}</td></tr>`).join('');
  } catch { empty.textContent = T('The photographs did not load. Reload the page to try again.'); }
})();
