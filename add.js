(async () => {
  const snap = await SITE.snap().catch(() => null);
  const me = await member(); if (!me) { if (snap) $('gate').querySelector('p').textContent = T('Your photograph is ready and waits in the form. Sign in to add it.'); return; }
  const form = $('form'), msg = $('msg'), btn = $('send');
  const frame = FRAME.setup($('frame'));
  let photo, marker, busy = false;
  if (me.blocked) { form.hidden = true; msg.textContent = T('This account cannot add photographs.'); $('inside').append(msg); return; }
  const map = L.map('pick', { minZoom: 2 }).setView([48, 15], 3);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' }).addTo(map);
  const place = ll => { if (marker) marker.setLatLng(ll); else marker = L.marker(ll, { draggable: true, icon: L.divIcon({ className: 'pin manhole', iconSize: [28, 28] }) }).addTo(map); $('where').textContent = T('Place marked. Drag the pin to adjust it.'); };
  map.on('click', ev => place(ev.latlng.wrap()));
  // Phones often leave the place out of a photograph, so the device can be asked instead.
  let fromPhoto = false;
  const locate = () => new Promise(ok => {
    if (!navigator.geolocation) { $('where').textContent = T('Your location is not available. Click the map instead.'); return ok(); }
    $('where').textContent = T('Finding your location…');
    navigator.geolocation.getCurrentPosition(p => { if (!fromPhoto) { const ll = [p.coords.latitude, p.coords.longitude]; place(ll); map.setView(ll, 17); $('where').textContent = T('Place set to where you are now. Drag the pin to adjust it.'); } ok(); }, () => { $('where').textContent = T('Your location is not available. Click the map instead.'); ok(); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 });
  });
  const kinds = () => { const art = form.elements.kind.value !== 'manhole', t = form.elements.title; $('iron').hidden = art; $('art').hidden = !art; t.required = !art; t.parentNode.firstChild.data = T(art ? 'Title (optional)' : 'Title'); }; form.querySelectorAll('[name=kind]').forEach(r => r.addEventListener('change', kinds)); kinds();
  $('mine').onclick = () => { fromPhoto = false; locate(); };
  const at = (new URLSearchParams(location.search).get('at') || '').split(',').map(Number);
  if (at.length === 2 && at.every(Number.isFinite) && Math.abs(at[0]) <= 85 && Math.abs(at[1]) <= 180) { place(at); map.setView(at, 17); }
  const shrink = (img, max, q) => new Promise((ok, no) => {
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', q);
  });
  const fit = async (img, max) => { for (const [m, q] of [[max, .84], [max, .76], [max, .68], [1400, .7], [1200, .68], [1000, .6]]) { const b = await shrink(img, Math.min(m, max), q); if (b.size < 1350000) return b; } throw new Error('size'); };
  const take = async (f, input, view) => {
    if (f) fromPhoto = false; photo = null; $('frame').hidden = true; msg.textContent = '';
    if (!f) return;
    if (f.size > 50e6) { input.value = ''; msg.textContent = $('heavy').textContent = T('This photograph is heavier than 50 MB. Choose a smaller one.'); return; }
    $('heavy').textContent = '';
    try {
      const img = await createImageBitmap(f, { imageOrientation: 'from-image' });
      photo = await createImageBitmap(await shrink(img, view ? 3840 : 2600, .92)); img.close();
      $('preview').src = URL.createObjectURL(await shrink(photo, 900, .8)); $('frame').hidden = false; const k = view?.w ? photo.width / view.w : 1; frame.load(photo, form.elements.kind.value === 'manhole', view && { ...view, x: view.x * k, y: view.y * k, s: view.s * k });
    } catch { msg.textContent = T('This file could not be opened as a photograph. Try a JPEG or PNG.'); return; }
    const gps = await exifr.gps(f).catch(() => null);
    if (gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude)) { place([gps.latitude, gps.longitude]); map.setView([gps.latitude, gps.longitude], 16); fromPhoto = true; $('where').textContent = T('Place read from the photograph. Drag the pin if it is off.'); }
    else if (input.id === 'shot') locate();
    else if (!marker) $('where').textContent = T('This photograph does not hold its place. Use your location or click the map.');
  };
  for (const input of [$('file'), $('shot')]) input.addEventListener('change', () => take(input.files[0], input));
  if (snap) { SITE.snap(null).catch(() => {}); take(snap.f || snap, $('shot'), snap.view); }
  $('shot').addEventListener('click', async ev => { if (!CAMERA.able()) return; ev.preventDefault(); const r = await CAMERA.open(form.elements.kind.value === 'manhole' ? '' : 'whole'); if (r) take(r.f, $('shot'), r.view); });
  form.addEventListener('submit', async ev => {
    ev.preventDefault(); if (busy) return;
    if (!photo) { msg.textContent = T('Choose a photograph first.'); return; }
    if (!marker) { msg.textContent = T('Mark the place on the map.'); return; }
    busy = true; btn.disabled = true; msg.textContent = T('Sending…');
    const live = me.is_admin || (await db.rpc('publishes_now')).data === true, id = crypto.randomUUID(), a = `${me.id}/${id}.jpg`, b = `${me.id}/${id}-s.jpg`, box = db.storage.from(live ? 'photos' : 'pending'), ll = marker.getLatLng().wrap(), v = n => form.elements[n].value.trim();
    try {
      const cut = frame.whole ? photo : frame.shot(1600), big = await fit(cut, 1600), small = await shrink(cut, 520, .8);
      for (const [p, blob] of [[a, big], [b, small]]) { let error; for (let k = 0; k < 3; k++) { ({ error } = await box.upload(p, blob, { contentType: 'image/jpeg' })); if (error && k && +error.statusCode === 409) error = null; if (!error) break; await new Promise(r => setTimeout(r, 1500 * (k + 1))); } if (error) throw new Error(T('The photograph did not upload. Try again.')); }
      const { data, error } = await db.from('finds').insert({ kind: v('kind'), title: v('title') || `Street art, ${v('city')}`.slice(0, 120), artist: v('kind') === 'street_art' ? v('artist') : '', theme: v('kind') === 'street_art' ? v('theme') : '', description: v('description'), word: v('kind') === 'manhole' ? v('word') : '', purpose: v('kind') === 'manhole' ? v('purpose') : '', city: v('city'), country: v('country'), lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6), photo_path: a, thumb_path: b }).select('id,photo_path,status').single();
      if (error) throw new Error(error.code === 'P0001' ? T(`${error.message}.`) : T('The photograph was not saved. Check the fields and try again.'));
      if (me.is_admin && data.status === 'approved' && v('kind') === 'manhole') try { msg.textContent = T('Looking for look-alikes: {i} of {n}. Keep this page open.', { i: 1, n: 1 }); await SIMILAR.run([data], () => {}); } catch {}
      location.href = `/account.html?${data.status === 'approved' ? 'live' : 'sent'}=1`;
    } catch (err) { await box.remove([a, b]).catch(() => {}); msg.textContent = err.message; busy = false; btn.disabled = false; }
  });
})();
