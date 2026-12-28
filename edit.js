(async () => {
  const me = await member(); if (!me) return;
  const f = $('form'), el = f.elements, msg = $('msg'), id = new URLSearchParams(location.search).get('id') || '', stop = t => { f.hidden = true; $('stop').hidden = false; $('stop').textContent = t; };
  if (!/^[0-9a-f-]{1,36}$/.test(id)) { stop(T('This photograph is not on the site. It may have been removed.')); return; }
  const { data: o, error } = await db.from('finds').select('*').eq('id', id).maybeSingle();
  if (error) { stop(T('This did not load. Reload the page to try again.')); return; }
  if (!o || !me.is_admin) { stop(T('This photograph is not on the site. It may have been removed.')); return; }
  if (o.status !== 'approved') { stop(T('Only published photographs can be edited here.')); return; }
  const KEYS = ['title', 'word', 'purpose', 'artist', 'theme', 'description', 'city', 'country'];
  const kinds = () => { const art = el.kind.value !== 'manhole'; $('iron').hidden = art; $('art').hidden = !art; };
  el.kind.value = o.kind; KEYS.forEach(k => { el[k].value = o[k]; }); f.querySelectorAll('[name=kind]').forEach(r => r.addEventListener('change', kinds)); kinds();
  $('shot').src = SITE.photo(o.thumb_path); $('shot').alt = o.title; f.hidden = false;
  const map = L.map('pick', { minZoom: 2 }).setView([o.lat, o.lng], 17); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' }).addTo(map);
  const pin = L.marker([o.lat, o.lng], { draggable: true, icon: L.divIcon({ className: `pin ${o.kind}`, iconSize: [28, 28] }) }).addTo(map); let moved = false;
  pin.on('dragend', () => { moved = true; }); map.on('click', ev => { pin.setLatLng(ev.latlng.wrap()); moved = true; });
  let dirty = false; f.addEventListener('input', () => { dirty = true; msg.textContent = ''; });
  addEventListener('beforeunload', ev => { if (dirty || moved) ev.preventDefault(); });
  f.addEventListener('submit', async ev => {
    ev.preventDefault(); const b = $('send'); b.disabled = true; msg.textContent = '';
    const row = { kind: el.kind.value }; KEYS.forEach(k => { row[k] = el[k].value.trim(); });
    if (row.kind === 'manhole') row.artist = row.theme = ''; else row.word = row.purpose = '';
    row.title ||= `${row.kind === 'manhole' ? 'Manhole cover' : 'Street art'}, ${row.city}`.slice(0, 120);
    if (moved) { const p = pin.getLatLng().wrap(); row.lat = +p.lat.toFixed(6); row.lng = +p.lng.toFixed(6); }
    const { data, error } = await db.from('finds').update(row).eq('id', o.id).select('id'); b.disabled = false;
    if (error || !data.length) { msg.textContent = T('The photograph was not saved. Check the fields and try again.'); return; }
    dirty = moved = false; el.title.value = row.title; msg.textContent = T('Saved. The changes are on the site.');
  });
  $('back').onclick = () => { if (SITE.came()) history.back(); else location.href = SITE.page(o.id); };
})();
