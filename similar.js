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
  // Pairs as two pictures next to each other. Each waits for the owner's word and then leaves the list.
  const show = async (box, rows) => {
    const e = SITE.esc, by = new Map((await SITE.finds('manhole')).map(o => [o.id, o])), l = rows.filter(r => by.has(r.a) && by.has(r.b)).sort((x, y) => y.score - x.score);
    const pic = o => `<a href="/photo.html?id=${e(o.id)}" target="_blank" rel="noopener"><img loading="lazy" src="${e(SITE.photo(o.thumb_path))}" alt=""><strong>${e(o.title)}</strong>${e(SITE.place(o))}</a>`, none = () => { box.innerHTML = `<p>${T('Every pair is decided.')}</p>`; };
    if (!l.length) { none(); return; }
    box.innerHTML = `<p>${T('Decide on each pair. Alike ones stay on the “Look-alikes” page for everybody, the others are taken apart.')}</p>${l.map((r, i) => `<div class="pair" data-i="${i}"><div>${pic(by.get(r.a))}${pic(by.get(r.b))}</div><p>${T(r.score >= DESIGN.SAME ? 'Looks like the same design' : 'Looks alike')}</p><div class="acts"><button class="btn" type="button" data-v="1">${T('They are alike')}</button><button class="btn dark" type="button" data-v="-1">${T('They are not alike')}</button></div><p class="err" role="status"></p></div>`).join('')}`;
    box.onclick = async ev => { const b = ev.target.closest('.pair [data-v]'); if (!b) return; const d = b.closest('.pair'), r = l[d.dataset.i], bs = d.querySelectorAll('button'); bs.forEach(x => { x.disabled = true; }); const { data, error } = await db.from('matches').update({ verdict: +b.dataset.v }).eq('a', r.a).eq('b', r.b).select('a'); if (error || !data.length) { bs.forEach(x => { x.disabled = false; }); d.querySelector('.err').textContent = T('It did not work. Try again.'); } else { d.remove(); if (!box.querySelector('.pair')) none(); } };
  };
  const pairs = async () => { const out = []; for (let i = 0; ; i += 500) { const { data, error } = await db.from('matches').select('a,b,score').eq('verdict', 0).order('score', { ascending: false }).order('a').order('b').range(i, i + 499); if (error) throw error; out.push(...data); if (data.length < 500) return out; } };
  const missing = async () => {
    const done = new Set((await page('designs', 'find_id')).map(d => d.find_id));
    return (await SITE.finds('manhole')).filter(o => !done.has(o.id));
  };
  return { run, missing, show, pairs };
})();
