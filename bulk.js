/* Owner only: many photographs at once. */
(async () => {
  const me = await member(); if (!me) return;
  if (!me.is_admin) { $('inside').innerHTML = '<h1>Эта страница только для владельца сайта</h1>'; return; }
  const e = SITE.esc, list = $('list'), say = t => { $('state').textContent = t; }, USE = [['', 'Не указано'], ['sewer', 'Канализация'], ['rain', 'Дождевая вода'], ['water', 'Питьевая вода'], ['gas', 'Газ'], ['electricity', 'Электричество'], ['cables', 'Кабели связи'], ['heating', 'Отопление'], ['spring', 'Вода горячих источников']];
  const MAX = 20, cards = new Map(); let busy = false, n = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // OpenStreetMap asks for no more than one question a second.
  let line = Promise.resolve(); const ask = (path, q) => { const r = line.then(async () => { const a = await fetch(`https://nominatim.openstreetmap.org/${path}?${new URLSearchParams({ format: 'jsonv2', 'accept-language': 'en', ...q })}`); if (!a.ok) throw new Error('osm'); return a.json(); }); line = r.catch(() => {}).then(() => wait(1100)); return r; };
  const shrink = (img, max, q) => new Promise((ok, no) => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', q); });
  const open = async (f, max) => { const i = await createImageBitmap(f, { imageOrientation: 'from-image' }); const s = await createImageBitmap(await shrink(i, max, .92)); i.close(); return s; };
  const field = (c, k) => c.el.querySelector(`[name=${k}]`);
  const paint = c => { const cv = c.el.querySelector('canvas'); if (c.view.whole) { const s = Math.max(c.img.width, c.img.height); FRAME.draw(cv, c.img, { x: c.img.width / 2, y: c.img.height / 2, s, a: 0 }, 360); } else FRAME.draw(cv, c.img, c.view, 360); };
  const place = c => { c.el.querySelector('.where').innerHTML = c.at ? `Место из фото. <a href="https://www.openstreetmap.org/?mlat=${c.at[0]}&mlon=${c.at[1]}#map=17/${c.at[0]}/${c.at[1]}" target="_blank" rel="noopener">Посмотреть на карте</a>` : 'В фото нет места. Впишите город и страну, точка встанет в центр города.'; };
  const count = () => { const k = cards.size; $('go').hidden = $('fillbox').hidden = !k; $('go').textContent = `Опубликовать: ${k}`; };
  $('files').addEventListener('change', async () => {
    const all = [...$('files').files]; $('files').value = ''; if (!all.length || busy) return; busy = true; $('go').disabled = true; let bad = 0;
    const take = all.slice(0, Math.max(0, MAX - cards.size));
    for (const [i, f] of take.entries()) {
      say(`Открываю фото ${i + 1} из ${take.length}…`);
      try {
        const img = await open(f, 1000); let view; try { view = FRAME.seek(img); } catch { view = { x: img.width / 2, y: img.height / 2, s: Math.min(img.width, img.height), a: 0 }; }
        const gps = await exifr.gps(f).catch(() => null), id = ++n, el = document.createElement('article'); el.dataset.n = id;
        el.innerHTML = `<div><canvas width="360" height="360"></canvas><div class="acts"><button class="btn dark" type="button" data-do="frame">Поправить кадр</button><button class="btn dark" type="button" data-do="drop">Убрать</button></div></div><div>
          <label>Название<input name="title" maxlength="120"></label><div class="two"><label>Город<input name="city" maxlength="80"></label><label>Страна<input name="country" maxlength="80"></label></div>
          <div class="two"><label>Слово на крышке<input name="word" maxlength="60"></label><label>Что под крышкой<select name="purpose">${USE.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label></div>
          <label>Описание<textarea name="description" rows="2" maxlength="2000"></textarea></label><p class="where"></p><p class="err" role="status"></p></div>`;
        const c = { id, f, img, view, el, at: gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude) ? [+gps.latitude.toFixed(6), +gps.longitude.toFixed(6)] : null };
        cards.set(id, c); list.append(el); paint(c); place(c); count();
        if (c.at) ask('reverse', { lat: c.at[0], lon: c.at[1], zoom: 12 }).then(r => { const a = r.address || {}, city = a.city || a.town || a.village || a.municipality || a.county || ''; if (!field(c, 'city').value) field(c, 'city').value = city; if (!field(c, 'country').value) field(c, 'country').value = a.country || ''; }).catch(() => { c.el.querySelector('.err').textContent = 'Город не определился, впишите сами.'; });
      } catch { bad++; }
      await wait(0);
    }
    say([bad && `Не открылось фото: ${bad}.`, all.length > take.length && `За один раз можно ${MAX} фото, остальные добавьте потом.`].filter(Boolean).join(' ')); busy = false; $('go').disabled = false;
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
    if (!v('city') || v('country').length < 2) throw new Error('Впишите город и страну.');
    if (!at) {
      let r; try { r = await ask('search', { city: v('city'), country: v('country'), limit: 1 }); } catch { throw new Error('Карта не ответила. Попробуйте ещё раз.'); }
      if (!r.length) throw new Error('Такой город не нашёлся. Проверьте название.');
      at = [+(+r[0].lat).toFixed(6), +(+r[0].lon).toFixed(6)]; note = `${note}${note ? ' ' : ''}The pin marks the city centre, not the exact spot.`;
    }
    const big = await open(c.f, 2600), k = big.width / c.img.width, w = c.view; let cut = big;
    if (!w.whole) { cut = document.createElement('canvas'); FRAME.draw(cut, big, { x: w.x * k, y: w.y * k, s: w.s * k, a: w.a }, Math.max(400, Math.min(1600, Math.round(w.s * k)))); }
    try {
      for (const [p, blob] of [[a, await shrink(cut, 1600, .84)], [b, await shrink(cut, 520, .8)]]) { const { error } = await box.upload(p, blob, { contentType: 'image/jpeg' }); if (error) throw new Error('Фото не загрузилось. Попробуйте ещё раз.'); }
      const { data, error } = await db.from('finds').insert({ kind: 'manhole', title: v('title').length > 1 ? v('title') : `Manhole cover, ${v('city')}`, description: note, word: v('word'), purpose: v('purpose'), city: v('city'), country: v('country'), lat: at[0], lng: at[1], photo_path: a, thumb_path: b }).select('id,photo_path,status').single();
      if (error || data.status !== 'approved') throw new Error('Не сохранилось. Проверьте поля и попробуйте ещё раз.');
      return data;
    } catch (x) { await box.remove([a, b]).catch(() => {}); throw x; } finally { big.close(); }
  };
  $('go').onclick = async () => {
    if (busy) return; busy = true; $('go').disabled = true; const all = [...cards.values()], done = []; let i = 0;
    for (const c of all) {
      say(`Публикую ${++i} из ${all.length}. Не закрывайте страницу.`); const err = c.el.querySelector('.err'); err.textContent = '';
      try { done.push(await send(c)); c.img.close(); c.el.remove(); cards.delete(c.id); } catch (x) { err.textContent = x.message; }
      count();
    }
    let s = `Опубликовано: ${done.length}.${cards.size ? ` Осталось исправить: ${cards.size}.` : ''}`; say(s);
    if (done.length) try { const r = await SIMILAR.run(done, (a, b) => say(`${s} Ищу похожие люки: ${a} из ${b}. Не закрывайте страницу.`)); s += r.pairs ? ` Найдено похожих пар: ${r.pairs}.` : ' Похожих люков не нашлось.'; } catch {}
    say(s); busy = false; $('go').disabled = false;
  };
  addEventListener('beforeunload', ev => { if (cards.size) ev.preventDefault(); });
})();
