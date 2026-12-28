(async () => {
  const e = SITE.esc, KINDS = { manhole: T('Manhole cover'), street_art: T('Street art') };
  const map = L.map('map', { worldCopyJump: true, minZoom: 2, zoomControl: false }).setView([32, 15], 3);
  L.control.zoom({ position: 'topright' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' }).addTo(map);
  const note = document.getElementById('note'), say = (h, p) => { note.querySelector('h1').textContent = h; note.querySelector('p').textContent = p; note.hidden = false; };
  let items;
  try { items = await SITE.finds(); } catch { say(T('The photographs did not load'), T('Check your connection and reload the page.')); return; }
  const group = L.markerClusterGroup({ showCoverageOnHover: false, iconCreateFunction: c => L.divIcon({ className: 'pile', html: c.getChildCount(), iconSize: [44, 44] }) });
  const pins = new Map(items.map(o => {
    const m = L.marker([o.lat, o.lng], { title: o.title, icon: L.divIcon({ className: `pin ${o.kind}`, iconSize: [24, 24] }) });
    let node; m.bindPopup(() => { if (!node) { node = document.createElement('div'); node.innerHTML = `<div class="pop"><a href="${SITE.page(o.id)}"><img src="${e(SITE.photo(o.thumb_path))}" alt=""></a><strong>${e(o.title)}</strong><br>${KINDS[o.kind]}, ${e(SITE.place(o))}${o.artist ? `<br>${T('Artist: {name}', { name: e(o.artist) })}` : ''}${o.word || SITE.USES[o.purpose] ? `<br>${[o.word && e(o.word), SITE.USES[o.purpose] && T(SITE.USES[o.purpose])].filter(Boolean).join(': ')}` : ''}${o.description ? `<p>${e(o.description)}</p>` : ''}${SITE.by(o)}<p><a href="${SITE.page(o.id)}">${T('Open the photograph')}</a></p>${o.kind === 'manhole' ? `<button class="btn dark" type="button" data-like="${e(o.id)}" hidden></button>` : ''}</div>`; AVATAR.fill(node); } return node; }, { maxHeight: 340, maxWidth: 250, autoPanPaddingTopLeft: [16, 76], autoPanPaddingBottomRight: [16, 16] });
    return [o.id, { o, m }];
  }));
  map.addLayer(group);
  // The first view is set at once: an unfinished zoom would undo whatever is opened next.
  let settled = false; setTimeout(() => { settled = true; }, 1500);
  const show = (kind, only) => {
    group.clearLayers(); note.hidden = true; all.hidden = true;
    const ms = [...pins.values()].filter(x => only ? only.has(x.o.id) : !kind || x.o.kind === kind).map(x => x.m);
    group.addLayers(ms);
    if (ms.length) map.fitBounds(group.getBounds().pad(.2), { maxZoom: 12, animate: settled });
    else say(T(kind === 'street_art' ? 'No street art on the map yet' : kind ? 'No covers on the map yet' : 'Nothing on the map yet'), T('Each photograph gets a pin here once it is published.'));
  };
  const all = note.appendChild(document.createElement('button')); all.className = 'btn'; all.type = 'button'; all.textContent = T('Show everything'); all.hidden = true;
  all.onclick = () => { history.replaceState(null, '', '/map.html'); document.querySelector('[name=kind]').checked = true; show(''); };
  const similar = async id => (await SITE.similar([id])).filter(m => pins.has(m.with));
  const showLike = async id => {
    const it = pins.get(id); if (!it) return false;
    let m; try { m = await similar(id); } catch { return false; } if (!m.length) return false;
    map.closePopup(); show('', new Set([id, ...m.map(x => x.with)])); history.replaceState(null, '', `/map.html?like=${id}`);
    const same = m.filter(x => x.score >= SITE.SAME).length;
    say(T('Covers like “{title}”', { title: it.o.title }), [same && T('Same design: {n}.', { n: same }), m.length > same && T('Similar: {n}.', { n: m.length - same }), T('Pick a pin to open it.')].filter(Boolean).join(LANG === 'zh' || LANG === 'ja' ? '' : ' ')); all.hidden = false; return true;
  };
  map.on('popupopen', async ev => {
    const b = ev.popup.getElement().querySelector('[data-like]'); if (!b) return;
    let m; try { m = await similar(b.dataset.like); } catch { return; } if (!m.length) return;
    b.textContent = T('Show similar: {n}', { n: m.length }); b.hidden = false; b.onclick = () => showLike(b.dataset.like);
  });
  document.querySelectorAll('[name=kind]').forEach(r => r.addEventListener('change', () => show(r.value)));
  show('');
  const add = document.getElementById('addhere'), here = document.getElementById('here'); let me;
  // The add page starts from the spot being looked at, once it is close enough to be a street.
  add.addEventListener('click', () => { const c = me || (map.getZoom() >= 15 ? map.getCenter().wrap() : null); if (c) add.href = `/add.html?at=${c.lat.toFixed(6)},${c.lng.toFixed(6)}`; });
  map.on('dragstart', () => { me = null; });
  here.onclick = () => {
    here.disabled = true; here.textContent = T('Finding your location…');
    const done = () => { here.disabled = false; here.textContent = T('Where I am'); };
    if (!navigator.geolocation) { done(); say(T('Your location is not available. Click the map instead.'), ''); return; }
    navigator.geolocation.getCurrentPosition(p => {
      done(); me = L.latLng(p.coords.latitude, p.coords.longitude); note.hidden = true; map.setView(me, 16);
      if (map.dot) map.dot.setLatLng(me); else map.dot = L.circleMarker(me, { radius: 9, color: '#fff', weight: 3, fillColor: '#2a7de1', fillOpacity: 1 }).addTo(map);
    }, () => { done(); say(T('Your location is not available. Click the map instead.'), ''); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  };
  const q = new URLSearchParams(location.search);
  if (q.get('author')) { const own = items.filter(o => o.author_id === q.get('author')); if (own.length) { show('', new Set(own.map(o => o.id))); say(own[0].author_name, `${T('Photographs: {n}', { n: own.length })}. ${T('Pick a pin to open it.')}`); all.hidden = false; return; } }
  const word = (q.get('word') || '').trim().slice(0, 60), same = word ? new Set(items.filter(o => (o.word || '').toLowerCase().includes(word.toLowerCase())).map(o => o.id)) : new Set();
  if (same.size) { show('', same); say(word, `${T('Same word: {n}.', { n: same.size })} ${T('Pick a pin to open it.')}`); all.hidden = false; return; }
  if (q.get('town')) { const own = items.filter(o => { const s = SITE.spot(o); return s === q.get('town') || s.split('/')[0] === q.get('town'); }); if (own.length) { show('', new Set(own.map(o => o.id))); say(q.get('town').includes('/') ? SITE.place(own[0]) : SITE.land.show(own[0].country), `${T('Photographs: {n}', { n: own.length })}. ${T('Pick a pin to open it.')}`); all.hidden = false; return; } }
  if (q.get('land')) {
    const lands = q.get('land').split(',').filter(c => /^[A-Z]{2}$/.test(c)), hit = new Set(items.filter(o => o.kind === 'manhole' && lands.includes(SITE.land.code(o.country))).map(o => o.id));
    if (hit.size) show('', hit); else { group.clearLayers(); }
    say(word || lands.map(SITE.land.name).join(', '), T('Covers from: {places}', { places: lands.map(SITE.land.name).join(', ') }) + (hit.size ? '' : `${LANG === 'zh' || LANG === 'ja' ? '。' : '. '}${T('No covers from here yet. Yours can be the first.')}`)); all.hidden = false; return;
  }
  if (q.has('like') && await showLike(q.get('like'))) return;
  const want = pins.get(q.get('id') || q.get('like'));
  // Opened by place, not by pin, because covers in one town can share a point.
  if (want) { map.stop(); map.setView([want.o.lat, want.o.lng], 14, { animate: false }); L.popup({ autoPan: false, maxHeight: 340, maxWidth: 250, autoPanPaddingTopLeft: [16, 76], autoPanPaddingBottomRight: [16, 16] }).setLatLng([want.o.lat, want.o.lng]).setContent(want.m.getPopup().getContent()).openOn(map);
    // Centre the bubble itself, so that all of it is in view.
    const box = document.querySelector('.leaflet-popup'); if (box) map.panBy([0, -Math.max(0, box.offsetHeight + 100 - map.getSize().y / 2)], { animate: false }); }
})();
