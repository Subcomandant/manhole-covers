/* Public browser settings. Access is enforced by the database rules, not by this key. */
window.SITE = { url: 'https://qmmzvjcirntfhsxommxr.supabase.co', key: 'sb_publishable_vTOwv_z18boG67ZHLqaEfQ_0Yhginn9' };
SITE.photo = p => `${SITE.url}/storage/v1/object/public/photos/${p}`;
SITE.esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
SITE.count = n => `${n} ${n === 1 ? 'like' : 'likes'}`;
SITE.card = o => `<a href="/photo.html?id=${SITE.esc(o.id)}"><img loading="lazy" src="${SITE.esc(SITE.photo(o.thumb_path))}" alt=""><strong>${SITE.esc(o.title)}</strong>${SITE.esc(o.city)}, ${SITE.esc(o.country)}${o.likes ? `<br>${SITE.count(o.likes)}` : ''}</a>`;
SITE.finds = async kind => {
  const q = new URLSearchParams({ select: 'id,author_name,kind,title,description,city,country,lat,lng,photo_path,thumb_path,likes', status: 'eq.approved', order: 'created_at.desc', limit: '1000' });
  if (kind) q.set('kind', `eq.${kind}`);
  const r = await fetch(`${SITE.url}/rest/v1/finds?${q}`, { headers: { apikey: SITE.key } });
  if (!r.ok) throw new Error(r.status);
  return r.json();
};
/* Look-alikes of the given photographs: [{ id, with, score }], best first. */
SITE.SAME = .35;
SITE.similar = async ids => {
  if (!ids.length) return [];
  const l = ids.join(','), r = await fetch(`${SITE.url}/rest/v1/matches?${new URLSearchParams({ select: 'a,b,score', or: `(a.in.(${l}),b.in.(${l}))`, order: 'score.desc', limit: '500' })}`, { headers: { apikey: SITE.key } });
  if (!r.ok) throw new Error(r.status);
  const mine = new Set(ids);
  return (await r.json()).flatMap(m => [[m.a, m.b], [m.b, m.a]].filter(p => mine.has(p[0])).map(p => ({ id: p[0], with: p[1], score: m.score })));
};
