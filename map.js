(async () => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const map = L.map('map', { worldCopyJump: true, minZoom: 2 }).setView([32, 15], 3);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' }).addTo(map);
  const note = document.getElementById('note');
  let items;
  try { items = (await fetch('/archive-manifest.json').then(r => r.json())).items || []; }
  catch { note.querySelector('h1').textContent = 'The covers did not load'; note.querySelector('p').textContent = 'Check your connection and reload the page.'; note.hidden = false; return; }
  const has = v => v !== null && v !== undefined && v !== '' && Number.isFinite(+v);
  const placed = items.filter(o => has(o.lat) && has(o.lng));
  if (!placed.length) { note.hidden = false; return; }
  const group = L.markerClusterGroup({ showCoverageOnHover: false, iconCreateFunction: c => L.divIcon({ className: 'pile', html: c.getChildCount(), iconSize: [44, 44] }) });
  const pins = new Map();
  for (const o of placed) {
    const m = L.marker([+o.lat, +o.lng], { title: o.title || 'Manhole cover', icon: L.divIcon({ className: 'pile', iconSize: [24, 24] }) });
    m.bindPopup(`<div class="pop"><img src="${esc(o.thumbnail || o.image)}" alt=""><strong>${esc(o.title || 'Manhole cover')}</strong><br>${esc([o.city, o.country].filter(Boolean).join(', '))}</div>`);
    pins.set(String(o.id), m); group.addLayer(m);
  }
  map.addLayer(group).fitBounds(group.getBounds().pad(.2), { maxZoom: 12 });
  const want = pins.get(new URLSearchParams(location.search).get('id'));
  if (want) group.zoomToShowLayer(want, () => want.openPopup());
})();
