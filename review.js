(async () => {
  const me = await member(); if (!me) return;
  if (!me.is_admin) { $('inside').innerHTML = '<h1>Эта страница только для владельца сайта</h1>'; return; }
  const e = SITE.esc, list = $('list'), USE = [["", "Не указано"], ["sewer", "Канализация"], ["rain", "Дождевая вода"], ["water", "Питьевая вода"], ["gas", "Газ"], ["electricity", "Электричество"], ["cables", "Кабели связи"], ["heating", "Отопление"], ["spring", "Вода горячих источников"]], F = [['word', 'Слово на крышке'], ['title', 'Название'], ['city', 'Город'], ['country', 'Страна'], ['description', 'Описание']];
  let items = [], tab = 'pending', queue = Promise.resolve(), found = 0;
  const scan = finds => queue = queue.then(async () => {
    if (!finds.length) return; const s = $('scan');
    try {
      const r = await SIMILAR.run(finds, (i, n) => { s.textContent = `Ищу похожие люки: ${i} из ${n}. Не закрывайте страницу.`; });
      found += r.pairs; s.textContent = `${found ? `Найдено похожих пар: ${found}.` : 'Похожих пока нет.'}${r.failed ? ` Не удалось сверить: ${r.failed}. Нажмите «Найти похожие люки».` : ''}`;
    } catch { s.textContent = 'Поиск похожих не сработал. Фото опубликовано, сверить можно позже кнопкой «Найти похожие люки».'; }
    left();
  });
  const left = async () => { try { const m = await SIMILAR.missing(); $('scanall').hidden = !m.length; $('scanall').onclick = () => { $('scanall').hidden = true; scan(m); }; } catch {} };
  const unseen = async () => { const { count } = await db.from('finds').select('id', { count: 'exact', head: true }).eq('status', 'approved').is('reviewed_at', null); $('autotab').textContent = `Вышло без вас${count ? `: ${count}` : ''}`; };
  const day = d => new Date(`${d}T12:00`).toLocaleDateString('ru', { day: 'numeric', month: 'long' }), today = new Date().toLocaleDateString('sv');
  const away = d => { const on = d && d >= today; $('awaynow').textContent = on ? `включено по ${day(d)}` : 'выключено'; $('awayoff').hidden = !on; $('awaydate').min = today; $('awaydate').value = on ? d : ''; $('away').open ||= !!on; };
  const setAway = async d => { const { data, error } = await db.from('settings').update({ away_until: d }).eq('id', true).select('away_until'); if (error || !data.length) { $('awaymsg').textContent = 'Не сохранилось. Попробуйте ещё раз.'; return; } $('awaymsg').textContent = d ? 'Включено. Выключится само после этого дня.' : 'Выключено. Все фото снова ждут вас.'; away(d); };
  $('awayon').onclick = () => { const d = $('awaydate').value; if (!d || d < today) { $('awaymsg').textContent = 'Выберите день, начиная с сегодняшнего.'; return; } setAway(d); }; $('awayoff').onclick = () => setAway(null);
  db.from('settings').select('away_until').single().then(({ data }) => away(data?.away_until));
  const load = async () => {
    let q = db.from('finds').select('*').eq('status', tab === 'auto' ? 'approved' : tab); if (tab === 'auto') q = q.is('reviewed_at', null);
    const { data, error } = await q.order('created_at', { ascending: tab === 'pending' || tab === 'auto' }).limit(100);
    unseen();
    if (error) { list.textContent = 'Не загрузилось. Обновите страницу.'; return; }
    items = data; const t = await thumbs(items);
    list.innerHTML = items.length ? items.map(o => `<article data-id="${o.id}"><img src="${e(t.get(o.id))}" alt=""><div>
      <label>Тип<select name="kind"><option value="manhole"${o.kind === 'manhole' ? ' selected' : ''}>Люк</option><option value="street_art"${o.kind === 'street_art' ? ' selected' : ''}>Стрит-арт</option></select></label>
      <label>Что под крышкой<select name="purpose">${USE.map(([k, l]) => `<option value="${k}"${o.purpose === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      ${F.map(([k, l]) => `<label>${l}${k === 'description' ? `<textarea name="${k}" rows="3" maxlength="2000">${e(o[k])}</textarea>` : `<input name="${k}" value="${e(o[k])}">`}</label>`).join('')}
      <p><a href="https://www.openstreetmap.org/?mlat=${+o.lat}&mlon=${+o.lng}#map=17/${+o.lat}/${+o.lng}" target="_blank" rel="noopener">Место на карте</a>. Автор: ${e(o.author_name) || 'без имени'}</p>
      ${tab === 'auto' ? '<div class="acts"><button class="btn" data-do="approved">Всё хорошо</button><button class="btn dark" data-do="rejected">Снять с сайта</button><button class="btn dark" data-do="block">Заблокировать автора</button></div>' : tab === 'approved' ? '<div class="acts"><button class="btn" data-do="approved">Сохранить правки</button><button class="btn dark" data-do="rejected">Снять с сайта</button></div>' : `<label>Причина, если отклоняете (автор её увидит)<input name="review_note" maxlength="500" value="${e(o.review_note)}"></label><div class="acts"><button class="btn" data-do="approved">Одобрить</button>${tab === 'pending' ? '<button class="btn dark" data-do="rejected">Отклонить</button>' : ''}<button class="btn dark" data-do="block">Заблокировать автора</button></div>`}
      <p class="err" role="status"></p></div></article>`).join('') : '<p>Здесь пусто.</p>';
  };
  const move = async (from, to, p) => {
    const { error } = await db.storage.from(from).move(p, p, { destinationBucket: to });
    if (!error) return;
    const [dir, name] = p.split('/'), { data } = await db.storage.from(to).list(dir, { search: name });
    if (!(data || []).some(f => f.name === name)) throw new Error('Фото не перенеслось. Попробуйте ещё раз.');
  };
  list.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-do]'); if (!b) return;
    const card = b.closest('article'), o = items.find(x => x.id === card.dataset.id), err = card.querySelector('.err'), act = b.dataset.do;
    card.querySelectorAll('button').forEach(x => x.disabled = true); err.textContent = '';
    try {
      if (act === 'block') { const { error } = await db.rpc('set_blocked', { target: o.user_id, value: true }); if (error) throw new Error('Не получилось заблокировать.'); err.textContent = 'Автор больше не сможет добавлять фото.'; card.querySelectorAll('button').forEach(x => x.disabled = false); b.remove(); return; }
      const row = { status: act, reviewed_at: new Date().toISOString() };
      card.querySelectorAll('[name]').forEach(i => { row[i.name] = i.value.trim(); });
      if (act === 'approved') row.review_note = '';
      const from = o.status === 'approved' ? 'photos' : 'pending', to = act === 'approved' ? 'photos' : 'pending';
      if (from !== to) for (const p of [o.photo_path, o.thumb_path]) await move(from, to, p);
      const { data, error } = await db.from('finds').update(row).eq('id', o.id).select('id');
      if (error || !data.length) throw new Error('Не сохранилось. Проверьте поля и попробуйте ещё раз.');
      if (act === 'approved' && row.kind === 'manhole') scan([{ id: o.id, photo_path: o.photo_path }]);
      card.remove(); if (!list.children.length) load();
    } catch (x) { err.textContent = x.message; card.querySelectorAll('button').forEach(y => y.disabled = false); }
  });
  document.querySelectorAll('[name=tab]').forEach(r => r.addEventListener('change', () => { tab = r.value; load(); }));
  load(); left();
})();
