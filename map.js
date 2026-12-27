(async () => {
  const e = SITE.esc, KINDS = { manhole: 'Manhole cover', street_art: 'Street art' };
  const map = L.map('map', { worldCopyJump: true, minZoom: 2, zoomControl: false }).setView([32, 15], 3);
  L.control.zoom({ position: 'topright' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' }).addTo(map);
  const note = document.getElementById('note'), say = (h, p) => { note.querySelector('h1').textContent = h; note.querySelector('p').textContent = p; note.hidden = false; };
  let items;
  try { items = await SITE.finds(); } catch { say('The photographs did not load', 'Check your connection and reload the page.'); return; }
  const group = L.markerClusterGroup({ showCoverageOnHover: false, iconCreateFunction: c => L.divIcon({ className: 'pile', html: c.getChildCount(), iconSize: [44, 44] }) });
  const pins = new Map(items.map(o => {
    const m = L.marker([o.lat, o.lng], { title: o.title, icon: L.divIcon({ className: `pin ${o.kind}`, iconSize: [24, 24] }) });
    m.bindPopup(`<div class="pop"><a href="/photo.html?id=${e(o.id)}"><img src="${e(SITE.photo(o.thumb_path))}" alt="Open this photograph"></a><strong>${e(o.title)}</strong><br>${KINDS[o.kind]} in ${e(o.city)}, ${e(o.country)}${o.description ? `<p>${e(o.description)}</p>` : ''}${o.author_name ? `<p>Photo by ${e(o.author_name)}</p>` : ''}<p><a href="/photo.html?id=${e(o.id)}">Open the photograph</a></p>${o.kind === 'manhole' ? `<button class="btn dark" type="button" data-like="${e(o.id)}" hidden></button>` : ''}</div>`, { maxHeight: 340 });
    return [o.id, { o, m }];
  }));
  map.addLayer(group);
  const show = (kind, only) => {
    group.clearLayers(); note.hidden = true; all.hidden = true;
    const ms = [...pins.values()].filter(x => only ? only.has(x.o.id) : !kind || x.o.kind === kind).map(x => x.m);
    group.addLayers(ms);
    if (ms.length) map.fitBounds(group.getBounds().pad(.2), { maxZoom: 12 });
    else say(kind === 'street_art' ? 'No street art on the map yet' : kind ? 'No covers on the map yet' : 'Nothing on the map yet', 'Each photograph gets a pin here once it is published.');
  };
  const all = note.appendChild(document.createElement('button')); all.className = 'btn'; all.type = 'button'; all.textContent = 'Show everything'; all.hidden = true;
  all.onclick = () => { history.replaceState(null, '', '/map.html'); document.querySelector('[name=kind]').checked = true; show(''); };
  const similar = async id => (await SITE.similar([id])).filter(m => pins.has(m.with));
  const showLike = async id => {
    const it = pins.get(id); if (!it) return false;
    let m; try { m = await similar(id); } catch { return false; } if (!m.length) return false;
    map.closePopup(); show('', new Set([id, ...m.map(x => x.with)])); history.replaceState(null, '', `/map.html?like=${id}`);
    const same = m.filter(x => x.score >= SITE.SAME).length;
    say(`Like “${it.o.title}”`, `${same ? `${same} with the same design` : 'None with the same design'}${m.length > same ? `, ${m.length - same} similar` : ''}. Pick a pin to open it.`); all.hidden = false; return true;
  };
  map.on('popupopen', async ev => {
    const b = ev.popup.getElement().querySelector('[data-like]'); if (!b) return;
    let m; try { m = await similar(b.dataset.like); } catch { return; } if (!m.length) return;
    b.textContent = `Show ${m.length} similar`; b.hidden = false; b.onclick = () => showLike(b.dataset.like);
  });
  document.querySelectorAll('[name=kind]').forEach(r => r.addEventListener('change', () => show(r.value)));
  show('');
  const q = new URLSearchParams(location.search); if (q.has('like') && await showLike(q.get('like'))) return;
  const want = pins.get(q.get('id') || q.get('like'));
  // Opened by place, not by pin, because covers in one town can share a point.
  if (want) { map.setView([want.o.lat, want.o.lng], 14, { animate: false }); L.popup({ maxHeight: 340 }).setLatLng([want.o.lat, want.o.lng]).setContent(want.m.getPopup().getContent()).openOn(map); }
})();
