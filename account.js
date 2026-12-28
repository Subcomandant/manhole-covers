(async () => {
  const me = await member(); if (!me) return;
  const e = SITE.esc, STATUS = { pending: T('Waiting for review'), approved: T('Published'), rejected: T('Not published') };
  if (me.is_admin) { $('admin').hidden = $('bulk').hidden = $('keepall').hidden = false; $('keepall').title = T('Every photograph with its description in one file. Best done on a computer, once a month.'); }
  $('keepall').onclick = async () => {
    const b = $('keepall'), say = t => { $('keepsay').textContent = t; }; b.disabled = true; say(T('Loading…'));
    try { const r = await ARCHIVE.make((i, n) => say(T('Downloading: {i} of {n}. Keep this page open.', { i, n }))); ARCHIVE.save(r.file, `manhole-covers-${new Date().toISOString().slice(0, 10)}.zip`); say(T('Done. Keep the file somewhere safe.') + (r.lost ? ` ${T('Files that did not download: {n}.', { n: r.lost })}` : '')); } catch { say(T('The archive was not made. Try again.')); }
    b.disabled = false;
  };
  if (new URLSearchParams(location.search).has('sent')) $('sent').hidden = false; if (new URLSearchParams(location.search).has('live')) $('live').hidden = false;
  $('name').value = me.display_name;
  const q = new URLSearchParams(location.search), tabs = [...document.querySelectorAll('[name=tab]')], seen = new Set();
  const open = async t => {
    tabs.forEach(r => { r.checked = r.value === t; }); document.querySelectorAll('[data-tab]').forEach(s => { s.hidden = s.dataset.tab !== t; });
    history.replaceState(null, '', t === 'photos' ? '/account.html' : `/account.html?tab=${t}`); if (t !== 'photos' && t !== 'profile' && !seen.has(t)) { seen.add(t); if (t === 'following') follows(); else kept(t); }
  };
  // Photographs the person liked or saved, newest first, each with a way to take it off the list.
  const kept = async t => {
    const box = document.querySelector(`[data-tab=${t}]`), grid = box.querySelector('.grid'), err = box.querySelector('.err'), table = t === 'likes' ? 'likes' : 'saves', none = T(t === 'likes' ? 'You have not liked anything yet.' : 'You have not saved anything yet.');
    grid.textContent = T('Loading…'); let list;
    try { const [l, all] = await Promise.all([db.from(table).select('find_id').order('created_at', { ascending: false }).limit(1000), SITE.finds()]); if (l.error) throw l.error; const by = new Map(all.map(o => [o.id, o])); list = l.data.map(x => by.get(x.find_id)).filter(Boolean); } catch { grid.textContent = T('This did not load. Reload the page to try again.'); seen.delete(t); return; }
    const paint = () => { grid.innerHTML = list.length ? list.map(o => `<div>${SITE.card(o)}<button class="plain" type="button" data-off="${e(o.id)}" aria-label="${e(`${T('Remove')}: ${o.title}`)}">${T('Remove')}</button></div>`).join('') : ''; if (!list.length) grid.textContent = none; VIEWER.attach(grid, list); };
    grid.addEventListener('click', async ev => { const b = ev.target.closest('[data-off]'); if (!b) return; b.disabled = true; err.textContent = ''; const { error } = await db.from(table).delete().eq('find_id', b.dataset.off); if (error) { b.disabled = false; err.textContent = T('It was not removed. Try again.'); return; } list = list.filter(o => o.id !== b.dataset.off); paint(); });
    paint();
  };
  // Authors the person follows and what they have published, newest first. Opening the tab marks it all as seen.
  const follows = async () => {
    const box = document.querySelector('[data-tab=following]'), people = box.querySelector('.people'), grid = box.querySelector('.grid'), err = box.querySelector('.err'); let f, all;
    grid.textContent = T('Loading…');
    try { const [l, a] = await Promise.all([db.from('follows').select('author_id,seen_at').order('created_at', { ascending: false }), SITE.finds()]); if (l.error) throw l.error; f = l.data; all = a; } catch { grid.textContent = T('This did not load. Reload the page to try again.'); seen.delete('following'); return; }
    const isNew = o => { const x = f.find(y => y.author_id === o.author_id); return x && new Date(o.published_at) > new Date(x.seen_at); };
    const paint = () => {
      const list = all.filter(o => f.some(x => x.author_id === o.author_id)).sort((a, b) => new Date(b.published_at) - new Date(a.published_at)), who = f.map(x => all.find(o => o.author_id === x.author_id)).filter(Boolean);
      people.innerHTML = who.map(o => { const n = list.filter(x => x.author_id === o.author_id && isNew(x)).length; return `<li>${SITE.by(o)}${n ? `<b>${T('New photographs: {n}', { n })}</b>` : ''}<button class="plain" type="button" data-un="${e(o.author_id)}">${T('Unfollow')}</button></li>`; }).join(''); AVATAR.fill(people);
      grid.innerHTML = list.map(o => SITE.card(o).replace('<strong>', isNew(o) ? `<strong><mark>${T('New')}</mark> ` : '<strong>')).join(''); if (!who.length) grid.textContent = T('You do not follow anyone yet. Open an author’s page and press Follow.'); VIEWER.attach(grid, list);
    };
    people.onclick = async ev => { const b = ev.target.closest('[data-un]'); if (!b) return; b.disabled = true; err.textContent = ''; const { error } = await db.from('follows').delete().eq('author_id', b.dataset.un); if (error) { b.disabled = false; err.textContent = T('It did not work. Try again.'); return; } f = f.filter(x => x.author_id !== b.dataset.un); paint(); };
    paint(); if (f.length) { const { error } = await db.from('follows').update({ seen_at: new Date().toISOString() }).eq('user_id', me.id); if (!error) ME.fresh(); }
  };
  tabs.forEach(r => r.addEventListener('change', () => open(r.value)));
  let face = AVATAR.read(me.avatar) || AVATAR.isCover(me.avatar) ? me.avatar : '', fresh = ''; try { fresh = sessionStorage.getItem('new-face') || ''; sessionStorage.removeItem('new-face'); } catch {}
  if (AVATAR.isCover(fresh)) face = fresh; else fresh = '';
  const PARTS = ['Animal', 'Hat', 'Face', 'In the hand', 'Colour'];
  const look = () => {
    if (!AVATAR.put($('face'), face)) $('face').innerHTML = '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="10 9"/></svg>';
    const v = AVATAR.read(face); $('noface').hidden = !face; $('parts').hidden = !v; $('owncover').hidden = !AVATAR.isCover(face); $('namemsg').textContent = '';
    if (v) PARTS.forEach((p, i) => { $('parts').children[i].querySelector('output').textContent = T(AVATAR.LISTS[i][v[i]]); });
  };
  const arrow = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>`;
  $('parts').innerHTML = PARTS.map((p, i) => `<div><span>${T(p)}</span><button type="button" data-i="${i}" data-d="-1" aria-label="${T(p)}: ${T('Previous')}">${arrow('M15 4l-8 8 8 8')}</button><output></output><button type="button" data-i="${i}" data-d="1" aria-label="${T(p)}: ${T('Next')}">${arrow('M9 4l8 8-8 8')}</button></div>`).join('');
  $('parts').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const v = AVATAR.read(face), i = +b.dataset.i, n = AVATAR.LISTS[i].length; v[i] = (v[i] + +b.dataset.d + n) % n; face = v.join('-'); look(); });
  const ideas = () => { $('ideas').innerHTML = NAMES.few(4).map(n => `<button type="button">${e(n)}</button>`).join(''); };
  $('ideas').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { $('name').value = b.textContent; $('namemsg').textContent = ''; } });
  $('more').onclick = ideas; $('roll').onclick = () => { face = AVATAR.roll(); look(); }; $('noface').onclick = () => { face = ''; look(); }; ideas(); look();
  const keep = async () => { const p = { display_name: $('name').value.trim(), avatar: face }, { error } = await db.from('profiles').update(p).eq('id', me.id); $('namemsg').textContent = T(error ? 'It was not saved. Try again.' : 'Saved.'); if (!error) { ME.set({ id: me.id, ...p }); load(); } };
  $('nameform').addEventListener('submit', ev => { ev.preventDefault(); keep(); }); if (fresh) keep();
  if (['likes', 'saved', 'following', 'profile'].includes(q.get('tab'))) open(q.get('tab'));
  $('out').onclick = async () => { ME.set(null); await db.auth.signOut(); location.href = '/'; };
  const files = o => [o.photo_path, o.thumb_path], bucket = o => db.storage.from(o.status === 'approved' ? 'photos' : 'pending');
  let items = [];
  // Same design photographed by anyone else, or by you in another town.
  const news = async () => {
    const mine = items.filter(o => o.status === 'approved' && o.kind === 'manhole'); if (!mine.length) { $('news').hidden = true; return; }
    let m, all; try { [m, all] = await Promise.all([SITE.similar(mine.map(o => o.id)), SITE.finds('manhole')]); } catch { return; }
    const KEY = 'seen-pairs'; let seen = []; try { seen = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
    const rows = m.filter(x => x.score >= SITE.SAME).map(x => ({ x, a: mine.find(o => o.id === x.id), b: all.find(o => o.id === x.with) })).filter(r => r.a && r.b && SITE.town(r.a) !== SITE.town(r.b) && !(mine.some(o => o.id === r.b.id) && r.b.id < r.a.id));
    const key = r => `${r.a.id}.${r.b.id}`; rows.sort((p, q) => seen.includes(key(p)) - seen.includes(key(q)));
    $('news').hidden = !rows.length;
    $('newslist').innerHTML = rows.slice(0, 20).map(r => `<li><a href="${SITE.page(r.b.id)}"><img src="${e(SITE.photo(r.b.thumb_path))}" alt=""><span>${seen.includes(key(r)) ? '' : `<b>${T('New')}</b> `}${T('The design of “{title}” ({from}) also turns up here: {to}.', { title: e(r.a.title), from: e(SITE.place(r.a)), to: `<strong>${e(SITE.place(r.b))}</strong>` })}</span></a></li>`).join('');
    try { localStorage.setItem(KEY, JSON.stringify([...new Set([...rows.map(key), ...seen])].slice(0, 500))); } catch {}
  };
  const load = async () => {
    const { data, error } = await db.from('finds').select('*').eq('user_id', me.id).order('created_at', { ascending: false });
    if (error) { $('mine').textContent = T('Your photographs did not load. Reload the page to try again.'); return; }
    items = data; const page = items.find(o => o.status === 'approved' && o.author_id); $('mypage').hidden = !page; if (page) $('mypage').href = `/author.html?id=${page.author_id}`;
    const t = await thumbs(items);
    $('mine').innerHTML = items.length ? items.map(o => `<li>${o.status === 'approved' ? `<a href="${SITE.page(o.id)}" aria-label="${e(o.title)}"><img src="${e(t.get(o.id))}" alt=""></a>` : `<img src="${e(t.get(o.id))}" alt="">`}<div><strong>${o.status === 'approved' ? `<a href="${SITE.page(o.id)}">${e(o.title)}</a>` : e(o.title)}</strong><br>${e(SITE.place(o))}<br><span class="st ${o.status}">${STATUS[o.status]}</span>${o.status === 'approved' && o.likes ? `, ${SITE.count(o.likes)}` : ''}${o.review_note ? `<br>${e(o.review_note)}` : ''}</div>${me.is_admin && o.status === 'approved' ? `<a class="btn dark" href="/edit.html?id=${o.id}">${T('Edit')}</a>` : ''}<button class="btn dark" data-del="${o.id}">${T('Delete')}</button></li>`).join('') : `<li>${T('You have not added any photographs yet.')}</li>`; news();
  };
  $('mine').addEventListener('click', async ev => {
    if (ev.target.closest('a')) { SITE.trail(items.filter(o => o.status === 'approved')); return; }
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
    ME.set(null); await db.auth.signOut({ scope: 'local' }); location.href = '/';
  };
  load();
})();
