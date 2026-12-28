/* Public browser settings. Access is enforced by the database rules, not by this key. */
window.SITE = { url: 'https://qmmzvjcirntfhsxommxr.supabase.co', key: 'sb_publishable_vTOwv_z18boG67ZHLqaEfQ_0Yhginn9' };
SITE.THEMES = { people: 'People', animals: 'Animals', nature: 'Nature', history: 'City and history', music: 'Music and film', fantasy: 'Fantasy', letters: 'Lettering', abstract: 'Abstract' };
SITE.USES = { sewer: 'Sewer', rain: 'Rainwater', water: 'Drinking water', gas: 'Gas', electricity: 'Electricity', cables: 'Communication cables', heating: 'Heating', spring: 'Hot spring water' };
SITE.photo = p => `${SITE.url}/storage/v1/object/public/photos/${p}`;
SITE.esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/* True on the built site, where every photograph and place has a page of its own. */
SITE.PAGES = false;
SITE.page = id => SITE.PAGES ? `/c/${encodeURIComponent(id)}.html` : `/photo.html?id=${encodeURIComponent(id)}`;
SITE.where = at => SITE.PAGES ? `/places/${at.split('/').map(encodeURIComponent).join('/') || 'index'}.html` : `/place.html${at ? `?at=${encodeURIComponent(at)}` : ''}`;
/* Opens the phone's own share sheet, or copies the link. A page that is not built yet is replaced by the plain one. */
SITE.share = async (title, path, plain, say) => {
  let to = plain; if (SITE.PAGES) try { if ((await fetch(path, { method: 'HEAD' })).ok) to = path; } catch {}
  const url = new URL(to, location.origin).href;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) try { await navigator.share({ title, url }); return; } catch (x) { if (x.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); say(T('Link copied.')); } catch { say(url); }
};
/* Whether the page was opened from another page of this site, so that Back leads there. */
SITE.came = () => history.length > 1 && document.referrer.startsWith(`${location.origin}/`);
/* The list a photograph was opened from, so that its page can turn to the next one. */
SITE.trail = l => { try { if (l) sessionStorage.setItem('trail', JSON.stringify(l.map(o => o.id))); else return JSON.parse(sessionStorage.getItem('trail') || '[]'); } catch {} return []; };
/* A photograph taken on the first page waits in this browser until the form picks it up, also through a sign-in. */
SITE.snap = async f => {
  const d = await new Promise((ok, no) => { const r = indexedDB.open('snap', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const run = (mode, fn) => new Promise((ok, no) => { const t = d.transaction('s', mode), r = fn(t.objectStore('s')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); });
  try { if (f) return await run('readwrite', s => s.put({ f, at: Date.now() }, 'f')); if (f === null) return await run('readwrite', s => s.delete('f')); const x = await run('readonly', s => s.get('f')); return x && Date.now() - x.at < 36e5 ? x.f : null; } finally { d.close(); }
};
SITE.count = n => T.likes(n);
/* People type a country in any language; the site shows it in the visitor's. */
SITE.land = (() => {
  let names; const mine = new Intl.DisplayNames([LANG], { type: 'region' });
  const code = s => {
    if (!names) {
      names = new Map(Object.entries({ usa: 'US', uk: 'GB', england: 'GB', scotland: 'GB', 'czech republic': 'CZ' }));
      const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      for (const l of ['en', 'pl', 'uk', 'ru', 'lt', 'de', 'it', 'es', 'zh', 'ja', 'cs', 'fr', 'pt']) { const d = new Intl.DisplayNames([l], { type: 'region', fallback: 'none' }); for (const a of AZ) for (const b of AZ) { const n = d.of(a + b); if (n && !names.has(n.toLowerCase())) names.set(n.toLowerCase(), a + b); } }
    }
    return names.get(String(s).trim().toLowerCase());
  };
  const show = s => { const c = code(s); return c ? mine.of(c) : s; };
  return { code, show, name: c => mine.of(c) };
})();
/* One town, however its name was typed: with or without accents, in its own language or not. */
SITE.town = (() => { const S = { warsaw: 'warszawa', vienna: 'wien', rome: 'roma', prague: 'praha', cracow: 'krakow', kiev: 'kyiv', karlsbad: 'karlovy vary', breslau: 'wroclaw', venice: 'venezia', florence: 'firenze', milan: 'milano', naples: 'napoli', munich: 'munchen', cologne: 'koln', lisbon: 'lisboa', 'лодзь': 'lodz', 'варшава': 'warszawa', 'краков': 'krakow', 'вроцлав': 'wroclaw', 'вена': 'wien', 'прага': 'praha', 'рим': 'roma', 'берлин': 'berlin' }; return o => { const c = o.city.trim().toLowerCase().replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ø/g, 'o').normalize('NFD').replace(/\p{M}/gu, ''); return `${S[c] || c}|${SITE.land.code(o.country) || o.country}`; }; })();
/* The place as part of an address: country/town. And all places, countries with the most photographs first. */
SITE.spot = o => { const i = SITE.town(o).lastIndexOf('|'), s = x => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || '-'; return `${s(SITE.town(o).slice(i + 1))}/${s(SITE.town(o).slice(0, i))}`; };
SITE.spots = all => {
  const lands = new Map(), usual = l => { const n = new Map(); l.forEach(o => { const c = o.city.trim(); n.set(c, (n.get(c) || 0) + 1 + (/[^\x00-\x7f]/.test(c) ? .5 : 0)); }); return [...n].sort((a, b) => b[1] - a[1])[0][0]; };
  for (const o of all) { const key = SITE.spot(o), k = key.split('/')[0]; if (!lands.has(k)) lands.set(k, { key: k, name: SITE.land.show(o.country), n: 0, by: new Map() }); const l = lands.get(k); l.n++; if (!l.by.has(key)) l.by.set(key, { key, list: [] }); l.by.get(key).list.push(o); }
  return [...lands.values()].map(l => ({ key: l.key, name: l.name, n: l.n, towns: [...l.by.values()].map(t => ({ ...t, name: usual(t.list) })).sort((a, b) => b.list.length - a.list.length || a.name.localeCompare(b.name)) })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
};
SITE.place = o => `${o.city}, ${SITE.land.show(o.country)}`;
/* The author's small picture and name, leading to their page. Call AVATAR.fill on the element afterwards. */
SITE.by = o => o.author_id ? `<a class="by" href="/author.html?id=${SITE.esc(o.author_id)}">${o.author_avatar ? `<img data-face="${SITE.esc(o.author_avatar)}" alt="">` : ''}<span>${SITE.esc(o.author_name)}</span></a>` : '';
SITE.card = (o, own) => `<div class="card"><a data-id="${SITE.esc(o.id)}" href="${SITE.page(o.id)}"><img loading="lazy" src="${SITE.esc(SITE.photo(o.thumb_path))}" alt=""><strong>${SITE.esc(o.title)}</strong>${SITE.esc(SITE.place(o))}<span class="n">${o.likes ? SITE.count(o.likes) : ''}</span></a>${own ? '' : SITE.by(o)}<button class="sim" type="button" data-sim="${SITE.esc(o.id)}" hidden></button></div>`;
SITE.finds = async kind => {
  const q = new URLSearchParams({ select: 'id,author_name,kind,title,description,city,country,lat,lng,photo_path,thumb_path,likes,word,purpose,artist,theme,author_avatar,author_id,published_at', status: 'eq.approved', order: 'created_at.desc', limit: '1000' });
  if (kind) q.set('kind', `eq.${kind}`);
  const r = await fetch(`${SITE.url}/rest/v1/finds?${q}`, { headers: { apikey: SITE.key } });
  if (!r.ok) throw new Error(r.status);
  return r.json();
};
/* Look-alikes of the given photographs: [{ id, with, score }], best first. */
SITE.SAME = .35;
/* Every look-alike pair, once a page: a map from a photograph to its look-alikes, closest first. */
SITE.alike = (() => { let p; return () => p ||= (async () => {
  const m = new Map(), add = (a, b, score) => { if (!m.has(a)) m.set(a, []); m.get(a).push({ id: b, score }); };
  for (let i = 0; ; i += 1000) {
    const r = await fetch(`${SITE.url}/rest/v1/matches?${new URLSearchParams({ select: 'a,b,score', verdict: 'neq.-1', order: 'score.desc,a,b', limit: '1000', offset: String(i) })}`, { headers: { apikey: SITE.key } }); if (!r.ok) { p = null; throw new Error(r.status); }
    const l = await r.json(); for (const x of l) { add(x.a, x.b, x.score); add(x.b, x.a, x.score); } if (l.length < 1000) return m;
  }
})().catch(e => { p = null; throw e; }); })();
SITE.simlabel = n => T('Similar: {n}.', { n }).replace(/[.。]$/, '');
SITE.similar = async ids => {
  if (!ids.length) return [];
  const l = ids.join(','), r = await fetch(`${SITE.url}/rest/v1/matches?${new URLSearchParams({ select: 'a,b,score', verdict: 'neq.-1', or: `(a.in.(${l}),b.in.(${l}))`, order: 'score.desc', limit: '500' })}`, { headers: { apikey: SITE.key } });
  if (!r.ok) throw new Error(r.status);
  const mine = new Set(ids);
  return (await r.json()).flatMap(m => [[m.a, m.b], [m.b, m.a]].filter(p => mine.has(p[0])).map(p => ({ id: p[0], with: p[1], score: m.score })));
};
