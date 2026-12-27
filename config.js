/* Public browser settings. Access is enforced by the database rules, not by this key. */
window.SITE = { url: 'https://qmmzvjcirntfhsxommxr.supabase.co', key: 'sb_publishable_vTOwv_z18boG67ZHLqaEfQ_0Yhginn9' };
SITE.photo = p => `${SITE.url}/storage/v1/object/public/photos/${p}`;
SITE.esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
SITE.finds = async kind => {
  const q = new URLSearchParams({ select: 'id,author_name,kind,title,description,city,country,lat,lng,photo_path,thumb_path', status: 'eq.approved', order: 'created_at.desc', limit: '1000' });
  if (kind) q.set('kind', `eq.${kind}`);
  const r = await fetch(`${SITE.url}/rest/v1/finds?${q}`, { headers: { apikey: SITE.key } });
  if (!r.ok) throw new Error(r.status);
  return r.json();
};
