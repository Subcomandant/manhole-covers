(async () => {
  const $ = id => document.getElementById(id), e = SITE.esc, box = $('groups'), empty = $('empty'); let same = [], near = [];
  try {
    const [m, all] = await Promise.all([SITE.alike(), SITE.finds('manhole')]), by = new Map(all.map(o => [o.id, o])), up = new Map(), root = x => { while (up.get(x) !== x) x = up.get(x); return x; };
    const pairs = [...m].flatMap(([a, l]) => l.filter(x => a < x.id && by.has(a) && by.has(x.id)).map(x => ({ a, b: x.id, score: x.score })));
    // Covers of one design are gathered into one group, however many there are; the merely alike stay in pairs.
    for (const p of pairs) if (p.score >= SITE.SAME) { for (const x of [p.a, p.b]) if (!up.has(x)) up.set(x, x); up.set(root(p.a), root(p.b)); }
    const g = new Map(); for (const x of up.keys()) { const r = root(x); if (!g.has(r)) g.set(r, []); g.get(r).push(by.get(x)); }
    // One cover for each town, the best liked: the same casting twice in one town is no find.
    const rank = m => { const l = [...new Map([...m].sort((x, y) => x.likes - y.likes).map(o => [SITE.town(o), o])).values()]; return { l, towns: l, lands: new Set(l.map(o => SITE.land.code(o.country) || o.country)).size }; };
    const sort = l => l.map(rank).filter(x => x.l.length > 1).sort((x, y) => y.lands - x.lands || y.towns.length - x.towns.length || y.l.length - x.l.length);
    same = sort([...g.values()]); near = sort(pairs.filter(p => p.score < SITE.SAME && !(up.has(p.a) && up.has(p.b) && root(p.a) === root(p.b))).map(p => [by.get(p.a), by.get(p.b)]));
  } catch { empty.textContent = T('This did not load. Reload the page to try again.'); return; }
  const paint = () => {
    const list = document.querySelector('[name=how]:checked').value === 'same' ? same : near;
    empty.hidden = !!list.length; empty.textContent = T('No pairs yet.');
    box.innerHTML = list.map((x, i) => `<section class="group"><h2>${x.towns.map(o => e(x.lands > 1 ? SITE.place(o) : o.city)).join(LANG === 'zh' || LANG === 'ja' ? '、' : ' / ')}</h2><div class="row">${x.l.slice(0, 8).map((o, n) => `<a href="${SITE.page(o.id)}" data-g="${i}" data-n="${n}"><img loading="lazy" src="${e(SITE.photo(o.thumb_path))}" alt="${e(o.title)}"><span>${e(o.city)}</span></a>`).join('')}</div><button class="btn dark" type="button" data-g="${i}" data-n="0">${T('Compare')}${x.l.length > 2 ? `: ${x.l.length}` : ''}</button></section>`).join('');
    box.onclick = ev => { const a = ev.target.closest('[data-g]'); if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); if (a.matches('button')) VIEWER.spread(list[a.dataset.g].l, a); else VIEWER.open(list[a.dataset.g].l, +a.dataset.n, a); };
  };
  document.querySelectorAll('[name=how]').forEach(r => r.addEventListener('change', paint)); $('sift').hidden = false; paint();
})();
