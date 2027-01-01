(async () => {
  const me = await member(); if (!me) return;
  if (!me.is_admin) { $('inside').innerHTML = `<h1>${T('This page is only for the site’s owner')}</h1>`; return; }
  const J = LANG === 'zh' || LANG === 'ja' ? '' : ' ';
  const e = SITE.esc, list = $('list'), USE = [["", T('Not sure')], ["sewer", T('Sewer')], ["rain", T('Rainwater')], ["water", T('Drinking water')], ["gas", T('Gas')], ["electricity", T('Electricity')], ["cables", T('Communication cables')], ["heating", T('Heating')], ["spring", T('Hot spring water')]], F = [['word', T('Word on the cover')], ['title', T('Title')], ['city', T('City')], ['country', T('Country')], ['description', T('Description')]];
  let items = [], tab = 'pending', queue = Promise.resolve(), found = 0;
  const scan = finds => queue = queue.then(async () => {
    if (!finds.length) return; const s = $('scan');
    try {
      const r = await SIMILAR.run(finds, (i, n) => { s.textContent = T('Looking for look-alikes: {i} of {n}. Keep this page open.', { i, n }); });
      found += r.pairs; s.textContent = [found ? T('Similar pairs found: {n}.', { n: found }) : T('No look-alikes so far.'), r.failed && T('Not compared: {n}. Press “Find look-alikes”.', { n: r.failed })].filter(Boolean).join(J);
    } catch { s.textContent = T('The search for look-alikes did not work. The photograph is published; press “Find look-alikes” later.'); }
    left();
  });
  const left = async () => { try { const m = await SIMILAR.missing(); $('scanall').hidden = !m.length; $('scanall').onclick = () => { $('scanall').hidden = true; scan(m); }; } catch {} };
  const unseen = async () => { const { count } = await db.from('finds').select('id', { count: 'exact', head: true }).eq('status', 'approved').is('reviewed_at', null); $('autotab').textContent = T('Published without you') + (count ? `: ${count}` : ''); };
  const day = d => new Date(`${d}T12:00`).toLocaleDateString(LANG, { day: 'numeric', month: 'long' }), today = new Date().toLocaleDateString('sv');
  const away = d => { const on = d && d >= today; $('awaynow').textContent = on ? T('on until {day}', { day: day(d) }) : T('off'); $('awayoff').hidden = !on; $('awaydate').min = today; $('awaydate').value = on ? d : ''; $('away').open ||= !!on; };
  const setAway = async d => { const { data, error } = await db.from('settings').update({ away_until: d }).eq('id', true).select('away_until'); if (error || !data.length) { $('awaymsg').textContent = T('It was not saved. Try again.'); return; } $('awaymsg').textContent = d ? T('On. It turns itself off after that day.') : T('Off. Every photograph waits for you again.'); away(d); };
  $('awayon').onclick = () => { const d = $('awaydate').value; if (!d || d < today) { $('awaymsg').textContent = T('Choose a day from today on.'); return; } setAway(d); }; $('awayoff').onclick = () => setAway(null);
  const trusted = async () => {
    const { data, error } = await db.rpc('trusted_list'), l = error ? [] : data; $('trustnow').textContent = T('Trusted authors: {n}', { n: l.length });
    $('trusted').innerHTML = l.map(t => `<li><span><strong>${e(t.email)}</strong><br>${t.joined ? e(t.name || '—') : T('has not signed in yet')}</span><button class="btn dark" type="button" data-email="${e(t.email)}">${T('Remove')}</button></li>`).join('');
  };
  $('trustform').onsubmit = async ev => { ev.preventDefault(); const i = ev.target.elements.email, email = i.value.trim().toLowerCase(), { error } = await db.from('trusted').insert({ email }); if (error && error.code !== '23505') { $('trustmsg').textContent = error.code === '23514' ? T('Check the address.') : T('It was not saved. Try again.'); return; } i.value = ''; $('trustmsg').textContent = T('Added. This person now publishes without review.'); trusted(); };
  $('trusted').onclick = async ev => { const b = ev.target.closest('[data-email]'); if (!b) return; b.disabled = true; const { data, error } = await db.from('trusted').delete().eq('email', b.dataset.email).select('email'); if (error || !data.length) { b.disabled = false; $('trustmsg').textContent = T('It was not saved. Try again.'); return; } $('trustmsg').textContent = T('Removed. Their new photographs wait for you again.'); trusted(); };
  trusted();
  db.from('settings').select('away_until').single().then(({ data }) => away(data?.away_until));
  const load = async () => {
    list.onclick = null; if (tab === 'pairs') { list.textContent = T('Loading…'); try { const p = await SIMILAR.pairs(); if (tab === 'pairs') await SIMILAR.show(list, p); } catch { list.textContent = T('This did not load. Reload the page to try again.'); } return; }
    let q = db.from('finds').select('*').eq('status', tab === 'auto' ? 'approved' : tab); if (tab === 'auto') q = q.is('reviewed_at', null);
    const { data, error } = await q.order('created_at', { ascending: tab === 'pending' || tab === 'auto' }).limit(100);
    unseen();
    if (error) { list.textContent = T('This did not load. Reload the page to try again.'); return; }
    items = data; const t = await thumbs(items);
    list.innerHTML = items.length ? items.map(o => `<article data-id="${o.id}"><img src="${e(t.get(o.id))}" alt=""><div>
      <label>${T('Kind')}<select name="kind"><option value="manhole"${o.kind === 'manhole' ? ' selected' : ''}>${T('Manhole cover')}</option><option value="street_art"${o.kind === 'street_art' ? ' selected' : ''}>${T('Street art')}</option></select></label>
      <label data-for="manhole">${T('What runs below')}<select name="purpose">${USE.map(([k, l]) => `<option value="${k}"${o.purpose === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label data-for="street_art">${T('Artist')}<input name="artist" maxlength="80" value="${e(o.artist)}"></label><label data-for="street_art">${T('Subject')}<select name="theme"><option value="">${T('Not sure')}</option>${Object.entries(SITE.THEMES).map(([k, l]) => `<option value="${k}"${o.theme === k ? ' selected' : ''}>${T(l)}</option>`).join('')}</select></label>
      ${F.map(([k, l]) => `<label${k === 'word' ? ' data-for="manhole"' : ''}>${l}${k === 'description' ? `<textarea name="${k}" rows="3" maxlength="2000">${e(o[k])}</textarea>` : `<input name="${k}" value="${e(o[k])}">`}</label>`).join('')}
      <p><a href="https://www.openstreetmap.org/?mlat=${+o.lat}&mlon=${+o.lng}#map=17/${+o.lat}/${+o.lng}" target="_blank" rel="noopener">${T('Place on the map')}</a>. ${T('Author: {name}', { name: e(o.author_name) || T('no name') })}</p>
      ${tab === 'auto' ? `<div class="acts"><button class="btn" data-do="approved">${T('All good')}</button><button class="btn dark" data-do="rejected">${T('Take off the site')}</button><button class="btn dark" data-do="block">${T('Block the author')}</button></div>` : tab === 'approved' ? `<div class="acts"><button class="btn" data-do="approved">${T('Save changes')}</button><button class="btn dark" data-do="rejected">${T('Take off the site')}</button></div>` : `<label>${T('Reason, if you decline (the author will see it)')}<input name="review_note" maxlength="500" value="${e(o.review_note)}"></label><div class="acts"><button class="btn" data-do="approved">${T('Approve')}</button>${tab === 'pending' ? `<button class="btn dark" data-do="rejected">${T('Decline')}</button>` : ''}<button class="btn dark" data-do="block">${T('Block the author')}</button></div>`}
      <p class="err" role="status"></p></div></article>`).join('') : `<p>${T('Nothing here.')}</p>`; list.querySelectorAll('article').forEach(suit);
  };
  // Only the fields that fit the kind are shown.
  const suit = a => { const k = a.querySelector('[name=kind]').value; a.querySelectorAll('[data-for]').forEach(l => { l.hidden = l.dataset.for !== k; }); };
  list.addEventListener('change', ev => { if (ev.target.name === 'kind') suit(ev.target.closest('article')); });
  const move = async (from, to, p) => {
    const { error } = await db.storage.from(from).move(p, p, { destinationBucket: to });
    if (!error) return;
    const [dir, name] = p.split('/'), { data } = await db.storage.from(to).list(dir, { search: name });
    if (!(data || []).some(f => f.name === name)) throw new Error(T('The photograph was not moved. Try again.'));
  };
  list.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-do]'); if (!b) return;
    const card = b.closest('article'), o = items.find(x => x.id === card.dataset.id), err = card.querySelector('.err'), act = b.dataset.do;
    card.querySelectorAll('button').forEach(x => x.disabled = true); err.textContent = '';
    try {
      if (act === 'block') { const { error } = await db.rpc('set_blocked', { target: o.user_id, value: true }); if (error) throw new Error(T('The author was not blocked. Try again.')); err.textContent = T('The author can no longer add photographs.'); card.querySelectorAll('button').forEach(x => x.disabled = false); b.remove(); return; }
      const row = { status: act, reviewed_at: new Date().toISOString() };
      card.querySelectorAll('[name]').forEach(i => { row[i.name] = i.value.trim(); });
      if (act === 'approved') row.review_note = ''; if (row.kind === 'manhole') row.artist = row.theme = ''; else { row.word = row.purpose = ''; row.title ||= `Street art, ${row.city}`; }
      const from = o.status === 'approved' ? 'photos' : 'pending', to = act === 'approved' ? 'photos' : 'pending';
      if (from !== to) for (const p of [o.photo_path, o.thumb_path]) await move(from, to, p);
      const { data, error } = await db.from('finds').update(row).eq('id', o.id).select('id');
      if (error || !data.length) throw new Error(T('The photograph was not saved. Check the fields and try again.'));
      if (act === 'approved' && row.kind === 'manhole') scan([{ id: o.id, photo_path: o.photo_path }]);
      card.remove(); if (!list.children.length) load();
    } catch (x) { err.textContent = x.message; card.querySelectorAll('button').forEach(y => y.disabled = false); }
  });
  document.querySelectorAll('[name=tab]').forEach(r => r.addEventListener('change', () => { tab = r.value; load(); }));
  load(); left();
})();
