(async () => {
  const me = await member(); if (!me) return;
  const form = $('form'), msg = $('msg'), btn = $('send');
  let big, small, marker, busy = false;
  if (me.blocked) { form.hidden = true; msg.textContent = 'This account cannot add photographs.'; $('inside').append(msg); return; }
  const map = L.map('pick', { minZoom: 2 }).setView([48, 15], 3);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' }).addTo(map);
  const place = ll => { if (marker) marker.setLatLng(ll); else marker = L.marker(ll, { draggable: true, icon: L.divIcon({ className: 'pin manhole', iconSize: [28, 28] }) }).addTo(map); $('where').textContent = 'Place marked. Drag the pin to adjust it.'; };
  map.on('click', ev => place(ev.latlng.wrap()));
  const shrink = (img, max, q) => new Promise((ok, no) => {
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', q);
  });
  $('file').addEventListener('change', async () => {
    const f = $('file').files[0]; big = small = null; $('preview').hidden = true; msg.textContent = '';
    if (!f) return;
    try {
      const img = await createImageBitmap(f, { imageOrientation: 'from-image' });
      big = await shrink(img, 1600, .84); small = await shrink(img, 520, .8);
      $('preview').src = URL.createObjectURL(small); $('preview').hidden = false;
    } catch { msg.textContent = 'This file could not be opened as a photograph. Try a JPEG or PNG.'; return; }
    const gps = await exifr.gps(f).catch(() => null);
    if (gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude)) { place([gps.latitude, gps.longitude]); map.setView([gps.latitude, gps.longitude], 16); $('where').textContent = 'Place read from the photograph. Drag the pin if it is off.'; }
  });
  form.addEventListener('submit', async ev => {
    ev.preventDefault(); if (busy) return;
    if (!big) { msg.textContent = 'Choose a photograph first.'; return; }
    if (!marker) { msg.textContent = 'Mark the place on the map.'; return; }
    busy = true; btn.disabled = true; msg.textContent = 'Sending…';
    const id = crypto.randomUUID(), a = `${me.id}/${id}.jpg`, b = `${me.id}/${id}-s.jpg`, box = db.storage.from('pending'), ll = marker.getLatLng().wrap(), v = n => form.elements[n].value.trim();
    try {
      for (const [p, blob] of [[a, big], [b, small]]) { const { error } = await box.upload(p, blob, { contentType: 'image/jpeg' }); if (error) throw new Error('The photograph did not upload. Try again.'); }
      const { error } = await db.from('finds').insert({ kind: v('kind'), title: v('title'), description: v('description'), city: v('city'), country: v('country'), lat: +ll.lat.toFixed(6), lng: +ll.lng.toFixed(6), photo_path: a, thumb_path: b });
      if (error) throw new Error(error.code === 'P0001' ? error.message : 'The photograph was not saved. Check the fields and try again.');
      location.href = '/account.html?sent=1';
    } catch (err) { await box.remove([a, b]).catch(() => {}); msg.textContent = err.message; busy = false; btn.disabled = false; }
  });
})();
