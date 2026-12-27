(async () => {
  const me = await member(); if (!me) return;
  const e = SITE.esc, STATUS = { pending: T('Waiting for review'), approved: T('Published'), rejected: T('Not published') };
  if (me.is_admin) $('admin').hidden = $('bulk').hidden = false;
  if (new URLSearchParams(location.search).has('sent')) $('sent').hidden = false; if (new URLSearchParams(location.search).has('live')) $('live').hidden = false;
  $('name').value = me.display_name;
  let face = AVATAR.read(me.avatar) ? me.avatar : '';
  const PARTS = ['Animal', 'Hat', 'Face', 'In the hand', 'Colour'];
  const look = () => {
    $('face').innerHTML = face ? AVATAR.svg(face) : '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="10 9"/></svg>';
    const v = AVATAR.read(face); $('noface').hidden = $('parts').hidden = !v; $('namemsg').textContent = '';
    if (v) PARTS.forEach((p, i) => { $('parts').children[i].querySelector('output').textContent = T(AVATAR.LISTS[i][v[i]]); });
  };
  const arrow = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>`;
  $('parts').innerHTML = PARTS.map((p, i) => `<div><span>${T(p)}</span><button type="button" data-i="${i}" data-d="-1" aria-label="${T(p)}: ${T('Previous')}">${arrow('M15 4l-8 8 8 8')}</button><output></output><button type="button" data-i="${i}" data-d="1" aria-label="${T(p)}: ${T('Next')}">${arrow('M9 4l8 8-8 8')}</button></div>`).join('');
  $('parts').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const v = AVATAR.read(face), i = +b.dataset.i, n = AVATAR.LISTS[i].length; v[i] = (v[i] + +b.dataset.d + n) % n; face = v.join('-'); look(); });
  const ideas = () => { $('ideas').innerHTML = NAMES.few(4).map(n => `<button type="button">${e(n)}</button>`).join(''); };
  $('ideas').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { $('name').value = b.textContent; $('namemsg').textContent = ''; } });
  $('more').onclick = ideas; $('roll').onclick = () => { face = AVATAR.roll(); look(); }; $('noface').onclick = () => { face = ''; look(); }; ideas(); look();
  $('nameform').addEventListener('submit', async ev => { ev.preventDefault(); const { error } = await db.from('profiles').update({ display_name: $('name').value.trim(), avatar: face }).eq('id', me.id); $('namemsg').textContent = T(error ? 'It was not saved. Try again.' : 'Saved.'); });
  $('out').onclick = async () => { await db.auth.signOut(); location.href = '/'; };
  const files = o => [o.photo_path, o.thumb_path], bucket = o => db.storage.from(o.status === 'approved' ? 'photos' : 'pending');
  let items = [];
  // Same design photographed by anyone else, or by you in another town.
  const news = async () => {
    const mine = items.filter(o => o.status === 'approved' && o.kind === 'manhole'); if (!mine.length) { $('news').hidden = true; return; }
    let m, all; try { [m, all] = await Promise.all([SITE.similar(mine.map(o => o.id)), SITE.finds('manhole')]); } catch { return; }
    const KEY = 'seen-pairs'; let seen = []; try { seen = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
    const rows = m.filter(x => x.score >= SITE.SAME).map(x => ({ x, a: mine.find(o => o.id === x.id), b: all.find(o => o.id === x.with) })).filter(r => r.a && r.b && r.a.city !== r.b.city && !(mine.some(o => o.id === r.b.id) && r.b.id < r.a.id));
    const key = r => `${r.a.id}.${r.b.id}`; rows.sort((p, q) => seen.includes(key(p)) - seen.includes(key(q)));
    $('news').hidden = !rows.length;
    $('newslist').innerHTML = rows.slice(0, 20).map(r => `<li><a href="/photo.html?id=${e(r.b.id)}"><img src="${e(SITE.photo(r.b.thumb_path))}" alt=""><span>${seen.includes(key(r)) ? '' : `<b>${T('New')}</b> `}${T('The design of “{title}” ({from}) also turns up here: {to}.', { title: e(r.a.title), from: e(SITE.place(r.a)), to: `<strong>${e(SITE.place(r.b))}</strong>` })}</span></a></li>`).join('');
    try { localStorage.setItem(KEY, JSON.stringify([...new Set([...rows.map(key), ...seen])].slice(0, 500))); } catch {}
  };
  const load = async () => {
    const { data, error } = await db.from('finds').select('*').eq('user_id', me.id).order('created_at', { ascending: false });
    if (error) { $('mine').textContent = T('Your photographs did not load. Reload the page to try again.'); return; }
    items = data; const t = await thumbs(items);
    $('mine').innerHTML = items.length ? items.map(o => `<li><img src="${e(t.get(o.id))}" alt=""><div><strong>${e(o.title)}</strong><br>${e(SITE.place(o))}<br><span class="st ${o.status}">${STATUS[o.status]}</span>${o.status === 'approved' && o.likes ? `, ${SITE.count(o.likes)}` : ''}${o.review_note ? `<br>${e(o.review_note)}` : ''}</div><button class="btn dark" data-del="${o.id}">${T('Delete')}</button></li>`).join('') : `<li>${T('You have not added any photographs yet.')}</li>`; news();
  };
  $('mine').addEventListener('click', async ev => {
    const b = ev.target.closest('[data-del]'); if (!b) return;
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = T('Delete for good?'); setTimeout(() => { delete b.dataset.sure; b.textContent = T('Delete'); }, 4000); return; }
    const o = items.find(x => x.id === b.dataset.del); b.disabled = true;
    await bucket(o).remove(files(o)); await db.from('finds').delete().eq('id', o.id); load();
  });
  $('erase').onclick = async () => {
    const b = $('erase'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = T('Yes, delete my account and photographs'); return; }
    b.disabled = true;
    for (const o of items) { const { error } = await bucket(o).remove(files(o)); if (error) { b.disabled = false; $('erasemsg').textContent = T('The photographs were not all removed. Try again.'); return; } }
    const { error } = await db.rpc('delete_my_account');
    if (error) { b.disabled = false; $('erasemsg').textContent = T('The account was not deleted. Try again.'); return; }
    await db.auth.signOut({ scope: 'local' }); location.href = '/';
  };
  load();
})();
