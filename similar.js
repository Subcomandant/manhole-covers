/* Owner only: describes published covers and stores the look-alikes. */
const SIMILAR = (() => {
  const page = async (table, cols) => {
    const out = [];
    for (let i = 0; ; i += 500) { const { data, error } = await db.from(table).select(cols).order('find_id').range(i, i + 499); if (error) throw error; out.push(...data); if (data.length < 500) return out; }
  };
  const run = async (finds, step = () => {}) => {
    const kept = new Map((await page('designs', 'find_id,sig')).map(d => [d.find_id, DESIGN.open(d.sig)]));
    let pairs = 0, failed = 0, n = 0;
    for (const o of finds) {
      step(++n, finds.length); await new Promise(r => setTimeout(r));
      try {
        const d = await DESIGN.photo(SITE.photo(o.photo_path)), rows = [];
        for (const [id, w] of kept) if (id !== o.id) { const s = DESIGN.like(d.search, w); if (s >= DESIGN.NEAR) rows.push({ a: id < o.id ? id : o.id, b: id < o.id ? o.id : id, score: Math.min(1, +s.toFixed(3)) }); }
        if (rows.length) { const { error } = await db.from('matches').upsert(rows); if (error) throw error; }
        const { error } = await db.from('designs').upsert({ find_id: o.id, sig: d.sig }); if (error) throw error;
        kept.set(o.id, DESIGN.open(d.sig)); pairs += rows.length;
      } catch { failed++; }
    }
    return { pairs, failed };
  };
  const missing = async () => {
    const done = new Set((await page('designs', 'find_id')).map(d => d.find_id));
    return (await SITE.finds('manhole')).filter(o => !done.has(o.id));
  };
  return { run, missing };
})();
