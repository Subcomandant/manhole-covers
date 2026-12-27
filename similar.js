/* Owner only: describes published covers and stores the look-alikes. */
const SIMILAR = (() => {
  const page = async (table, cols) => {
    const out = [];
    for (let i = 0; ; i += 500) { const { data, error } = await db.from(table).select(cols).order('find_id').range(i, i + 499); if (error) throw error; out.push(...data); if (data.length < 500) return out; }
  };
  const run = async (finds, step = () => {}) => {
    const kept = new Map((await page('designs', 'find_id,sig')).map(d => [d.find_id, DESIGN.open(d.sig)]));
    let pairs = 0, failed = 0, n = 0; const list = [];
    for (const o of finds) {
      step(++n, finds.length); await new Promise(r => setTimeout(r));
      try {
        const d = await DESIGN.photo(SITE.photo(o.photo_path)), rows = [];
        for (const [id, w] of kept) if (id !== o.id) { const s = DESIGN.like(d.search, w); if (s >= DESIGN.NEAR) rows.push({ a: id < o.id ? id : o.id, b: id < o.id ? o.id : id, score: Math.min(1, +s.toFixed(3)) }); }
        if (rows.length) { const { error } = await db.from('matches').upsert(rows); if (error) throw error; }
        const { error } = await db.from('designs').upsert({ find_id: o.id, sig: d.sig }); if (error) throw error;
        kept.set(o.id, DESIGN.open(d.sig)); pairs += rows.length; list.push(...rows);
      } catch { failed++; }
    }
    return { pairs, failed, list };
  };
  // Pairs as two pictures next to each other, with a way to take a wrong pair apart.
  const show = async (box, rows) => {
    const e = SITE.esc, by = new Map((await SITE.finds('manhole')).map(o => [o.id, o])), l = rows.filter(r => by.has(r.a) && by.has(r.b)).sort((x, y) => y.score - x.score);
    const pic = o => `<a href="/photo.html?id=${e(o.id)}" target="_blank" rel="noopener"><img loading="lazy" src="${e(SITE.photo(o.thumb_path))}" alt=""><strong>${e(o.title)}</strong>${e(SITE.place(o))}</a>`;
    box.innerHTML = l.length ? `<p>${T('Pairs found by the pattern. If two covers are not alike, take the pair apart.')}</p>${l.map((r, i) => `<div class="pair" data-i="${i}"><div>${pic(by.get(r.a))}${pic(by.get(r.b))}</div><p>${T(r.score >= DESIGN.SAME ? 'Looks like the same design' : 'Looks alike')}</p><button class="btn dark" type="button">${T('They are not alike')}</button><p class="err" role="status"></p></div>`).join('')}` : `<p>${T('No pairs yet.')}</p>`;
    box.onclick = async ev => { const b = ev.target.closest('.pair button'); if (!b) return; const d = b.closest('.pair'), r = l[d.dataset.i]; b.disabled = true; const { error } = await db.from('matches').delete().eq('a', r.a).eq('b', r.b); if (error) { b.disabled = false; d.querySelector('.err').textContent = T('It did not work. Try again.'); } else d.remove(); };
  };
  const pairs = () => SITE.alike().then(m => [...m].flatMap(([a, l]) => l.filter(x => a < x.id).map(x => ({ a, b: x.id, score: x.score }))));
  const missing = async () => {
    const done = new Set((await page('designs', 'find_id')).map(d => d.find_id));
    return (await SITE.finds('manhole')).filter(o => !done.has(o.id));
  };
  return { run, missing, show, pairs };
})();
