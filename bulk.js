/* Owner only: many photographs at once. */
(async () => {
  const me = await member(); if (!me) return;
  if (!me.is_admin) { $('inside').innerHTML = `<h1>${T('This page is only for the site’s owner')}</h1>`; return; }
  const J = LANG === 'zh' || LANG === 'ja' ? '' : ' ';
  const e = SITE.esc, list = $('list'), say = t => { $('state').textContent = t; }, USE = [['', T('Not sure')], ['sewer', T('Sewer')], ['rain', T('Rainwater')], ['water', T('Drinking water')], ['gas', T('Gas')], ['electricity', T('Electricity')], ['cables', T('Communication cables')], ['heating', T('Heating')], ['spring', T('Hot spring water')]];
  const MAX = 20, cards = new Map(); let busy = false, n = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // OpenStreetMap asks for no more than one question a second.
  let line = Promise.resolve(); const ask = (path, q) => { const r = line.then(async () => { const a = await fetch(`https://nominatim.openstreetmap.org/${path}?${new URLSearchParams({ format: 'jsonv2', 'accept-language': 'en', ...q })}`); if (!a.ok) throw new Error('osm'); return a.json(); }); line = r.catch(() => {}).then(() => wait(1100)); return r; };
  const shrink = (img, max, q) => new Promise((ok, no) => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', q); });
  const fit = async (img, max) => { for (const [m, q] of [[max, .84], [max, .76], [max, .68], [1400, .7], [1200, .68], [1000, .6]]) { const b = await shrink(img, Math.min(m, max), q); if (b.size < 1350000) return b; } throw new Error('size'); };
  const open = async (f, max) => { const i = await SITE.bitmap(f); const s = await createImageBitmap(await shrink(i, max, .92)); i.close(); return s; };
  const field = (c, k) => c.el.querySelector(`[name=${k}]`);
  const paint = c => { const cv = c.el.querySelector('canvas'); if (c.view.whole) { const s = Math.max(c.img.width, c.img.height); FRAME.draw(cv, c.img, { x: c.img.width / 2, y: c.img.height / 2, s, a: 0 }, 360); } else FRAME.draw(cv, c.img, c.view, 360); };
  const place = c => { c.el.querySelector('.where').innerHTML = c.at ? `${T('Place read from the photograph.')} <a href="https://www.openstreetmap.org/?mlat=${c.at[0]}&mlon=${c.at[1]}#map=17/${c.at[0]}/${c.at[1]}" target="_blank" rel="noopener">${T('See it on the map')}</a>` : T('This photograph does not hold its place. Enter the city and country, and the pin goes to the city centre.'); };
  const count = () => { const k = cards.size; $('go').hidden = $('fillbox').hidden = !k; $('go').textContent = T('Publish: {n}', { n: k }); };
  SITE.drop($('files'), T('Or drag photographs here from a folder.'));
  $('files').addEventListener('change', async () => {
    const got = [...$('files').files], all = got.filter(f => f.size <= 50e6), heavy = got.length - all.length; $('files').value = ''; if (busy) return; if (!all.length) { if (heavy) say(T('Heavier than 50 MB: {n}.', { n: heavy })); return; } busy = true; $('go').disabled = true; let bad = 0;
    const take = all.slice(0, Math.max(0, MAX - cards.size));
    for (const [i, f] of take.entries()) {
      say(T('Opening photograph {i} of {n}…', { i: i + 1, n: take.length }));
      try {
        const img = await open(f, 1000); let view; try { view = FRAME.seek(img); } catch { view = { x: img.width / 2, y: img.height / 2, s: Math.min(img.width, img.height), a: 0 }; }
        const gps = await SITE.gps(f), id = ++n, el = document.createElement('article'); el.dataset.n = id;
        el.innerHTML = `<div><canvas width="360" height="360"></canvas><div class="acts"><button class="btn dark" type="button" data-do="frame">${T('Adjust the frame')}</button><button class="btn dark" type="button" data-do="drop">${T('Remove')}</button></div></div><div>
          <label>${T('Title')}<input name="title" maxlength="120"></label><div class="two"><label>${T('City')}<input name="city" maxlength="80"></label><label>${T('Country')}<input name="country" maxlength="80"></label></div>
          <div class="two"><label>${T('Word on the cover')}<input name="word" maxlength="60"></label><label>${T('What runs below')}<select name="purpose">${USE.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label></div>
          <label>${T('Description')}<textarea name="description" rows="2" maxlength="2000"></textarea></label><p class="where"></p><p class="err" role="status"></p></div>`;
        const c = { id, f, img, view, el, at: gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude) ? [+gps.latitude.toFixed(6), +gps.longitude.toFixed(6)] : null };
        cards.set(id, c); list.append(el); paint(c); place(c); count();
        if (c.at) ask('reverse', { lat: c.at[0], lon: c.at[1], zoom: 12 }).then(r => { const a = r.address || {}, city = a.city || a.town || a.village || a.municipality || a.county || ''; if (!field(c, 'city').value) field(c, 'city').value = city; if (!field(c, 'country').value) field(c, 'country').value = a.country || ''; }).catch(() => { c.el.querySelector('.err').textContent = T('The city was not found. Enter it yourself.'); });
      } catch { bad++; }
      await wait(0);
    }
    say([heavy && T('Heavier than 50 MB: {n}.', { n: heavy }), bad && T('Not opened: {n}.', { n: bad }), all.length > take.length && T('Up to {n} photographs at a time. Add the rest later.', { n: MAX })].filter(Boolean).join(J)); busy = false; $('go').disabled = false;
  });
  $('fill').onclick = () => { for (const c of cards.values()) for (const [k, v] of [['city', $('allcity').value], ['country', $('allcountry').value]]) if (v.trim() && !field(c, k).value.trim()) field(c, k).value = v.trim(); };
  const dlg = $('dlg'), frame = FRAME.setup($('frame')); let now;
  list.addEventListener('click', ev => {
    const b = ev.target.closest('[data-do]'); if (!b || busy) return; const c = cards.get(+b.closest('article').dataset.n);
    if (b.dataset.do === 'drop') { c.img.close(); c.el.remove(); cards.delete(c.id); count(); return; }
    now = c; dlg.showModal(); frame.load(c.img, false, c.view);
  });
  $('done').onclick = () => { now.view = frame.view; dlg.close(); paint(now); };
  const send = async c => {
    const v = k => field(c, k).value.trim(), id = crypto.randomUUID(), a = `${me.id}/${id}.jpg`, b = `${me.id}/${id}-s.jpg`, box = db.storage.from('photos'); let at = c.at, note = v('description');
    if (!v('city') || v('country').length < 2) throw new Error(T('Enter the city and country.'));
    if (!at) {
      let r; try { r = await ask('search', { city: v('city'), country: v('country'), limit: 1 }); } catch { throw new Error(T('The map did not answer. Try again.')); }
      if (!r.length) throw new Error(T('This city was not found. Check the name.'));
      at = [+(+r[0].lat).toFixed(6), +(+r[0].lon).toFixed(6)]; note = `${note}${note ? ' ' : ''}The pin marks the city centre, not the exact spot.`;
    }
    const big = await open(c.f, 2600), k = big.width / c.img.width, w = c.view; let cut = big;
    if (!w.whole) { cut = document.createElement('canvas'); FRAME.draw(cut, big, { x: w.x * k, y: w.y * k, s: w.s * k, a: w.a }, Math.max(400, Math.min(1600, Math.round(w.s * k)))); }
    try {
      for (const [p, blob] of [[a, await fit(cut, 1600)], [b, await shrink(cut, 520, .8)]]) { let error; for (let k = 0; k < 3; k++) { ({ error } = await box.upload(p, blob, { contentType: 'image/jpeg' })); if (error && k && +error.statusCode === 409) error = null; if (!error) break; await wait(1500 * (k + 1)); } if (error) throw new Error(T('The photograph did not upload. Try again.')); }
      const { data, error } = await db.from('finds').insert({ kind: 'manhole', title: v('title').length > 1 ? v('title') : `Manhole cover, ${v('city')}`, description: note, word: v('word'), purpose: v('purpose'), city: v('city'), country: v('country'), lat: at[0], lng: at[1], photo_path: a, thumb_path: b }).select('id,photo_path,status').single();
      if (error || data.status !== 'approved') throw new Error(T('The photograph was not saved. Check the fields and try again.'));
      return data;
    } catch (x) { await box.remove([a, b]).catch(() => {}); throw x; } finally { big.close(); }
  };
  $('go').onclick = async () => {
    if (busy) return; $('pairs').innerHTML = ''; busy = true; $('go').disabled = true; const all = [...cards.values()], done = []; let i = 0;
    for (const c of all) {
      say(T('Publishing {i} of {n}. Keep this page open.', { i: ++i, n: all.length })); const err = c.el.querySelector('.err'); err.textContent = '';
      try { done.push(await send(c)); c.img.close(); c.el.remove(); cards.delete(c.id); } catch (x) { err.textContent = x.message; }
      count();
    }
    let s = T('Published: {n}.', { n: done.length }) + (cards.size ? J + T('Left to fix: {n}.', { n: cards.size }) : ''); say(s);
    if (done.length) try { const r = await SIMILAR.run(done, (a, b) => say(s + J + T('Looking for look-alikes: {i} of {n}. Keep this page open.', { i: a, n: b }))); if (r.list.length) await SIMILAR.show($('pairs'), r.list); s += J + (r.pairs ? T('Similar pairs found: {n}.', { n: r.pairs }) : T('No look-alikes found.')); } catch {}
    say(s); busy = false; $('go').disabled = false;
  };
  addEventListener('beforeunload', ev => { if (cards.size) ev.preventDefault(); });
})();
