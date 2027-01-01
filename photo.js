(async () => {
  const q = new URLSearchParams(location.search), KEY = 'like-after-sign-in';
  const say = t => { $('one').hidden = true; $('empty').hidden = false; $('empty').textContent = t; };
  let all, o, liked = false, busy = false, saved = false, saving = false;
  try { all = await SITE.finds(); } catch { say(T('The photograph did not load. Reload the page to try again.')); return; }
  const covers = all.filter(x => x.kind === 'manhole');
  const { data: { session } } = await db.auth.getSession();
  const paint = () => {
    $('like').textContent = T(liked ? 'Liked' : 'Like'); $('like').setAttribute('aria-pressed', liked);
    $('keep').textContent = saved ? T('Saved.').replace(/[.。]$/, '') : T('Save'); $('keep').setAttribute('aria-pressed', saved);
    $('count').textContent = o.likes ? SITE.count(o.likes) : T('No likes yet');
  };
  // Same casting first, then covers that only look alike.
  const alike = async it => {
    $('alike').hidden = $('simbtn').hidden = true; if (it.kind !== 'manhole') return;
    let m; try { m = await SITE.similar([it.id]); } catch { return; }
    if (o !== it) return;
    const found = m.map(x => ({ x, f: all.find(f => f.id === x.with) })).filter(p => p.f).slice(0, 12); if (!found.length) return;
    const same = found.filter(p => p.x.score >= SITE.SAME), far = [...new Set(same.map(p => p.f).filter(f => SITE.land.show(f.country) !== SITE.land.show(it.country)).map(f => SITE.land.show(f.country)))];
    $('alikeh').textContent = far.length ? T('This design also turns up elsewhere: {places}', { places: far.join(', ') }) : T(same.length ? 'This design turns up elsewhere' : 'Covers that look similar');
    $('alikep').textContent = T(same.length ? 'Matched by the pattern in the photographs, so it can be wrong now and then.' : 'The pattern is close, but probably not the same casting.');
    $('alikemap').href = `/map.html?like=${it.id}`; $('alikes').innerHTML = found.map(p => SITE.card(p.f)).join(''); VIEWER.attach($('alikes'), found.map(p => p.f)); $('alike').hidden = false; $('simbtn').textContent = SITE.simlabel(found.length); $('simbtn').hidden = false; $('simbtn').onclick = () => VIEWER.spread([o, ...found.map(p => p.f)], $('simbtn'), true);
  };
  // The arrows follow the list the photograph was opened from; without one, every photograph of its kind.
  let row = [];
  const turn = () => {
    const by = new Map(all.map(x => [x.id, x])), t = SITE.trail().map(i => by.get(i)).filter(Boolean); if (!row.includes(o)) row = t.length > 1 && t.includes(o) ? t : all.filter(x => x.kind === o.kind);
    const i = row.indexOf(o); $('prevone').hidden = i < 1; $('nextone').hidden = i > row.length - 2; $('turned').textContent = row.length > 1 ? T('{i} of {n}', { i: i + 1, n: row.length }) : '';
    if (row[i + 1]) new Image().src = SITE.photo(row[i + 1].photo_path);
  };
  const step = d => { const x = row[row.indexOf(o) + d]; if (x) show(x); };
  $('prevone').onclick = () => step(-1); $('nextone').onclick = () => step(1); $('back').onclick = () => { if (SITE.came()) history.back(); else location.href = '/'; };
  document.addEventListener('keydown', ev => { if (ev.altKey || ev.ctrlKey || ev.metaKey || document.querySelector('.viewer:not([hidden])') || ev.target.closest('input,select,textarea')) return; if (ev.key === 'ArrowLeft') step(-1); else if (ev.key === 'ArrowRight') step(1); });
  let sx = null, sy; $('pic').addEventListener('touchstart', ev => { sx = ev.touches.length === 1 ? ev.touches[0].clientX : null; sy = ev.touches[0].clientY; }, { passive: true });
  $('pic').addEventListener('touchend', ev => { if (sx === null) return; const dx = ev.changedTouches[0].clientX - sx, dy = ev.changedTouches[0].clientY - sy; sx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1); }, { passive: true });
  if (session) db.from('profiles').select('is_admin').eq('id', session.user.id).single().then(({ data }) => { $('edit').hidden = !data?.is_admin; });
  const show = async next => {
    o = next; turn(); $('edit').href = `/edit.html?id=${o.id}`; liked = saved = false; $('msg').textContent = '';
    history.replaceState(null, '', SITE.page(o.id)); document.title = `${o.title} | Manhole Covers Around the World`;
    $('pic').src = SITE.photo(o.photo_path); $('pic').alt = `${o.title}, ${o.city}`;
    $('title').textContent = o.title; $('place').innerHTML = `<a href="${SITE.where(SITE.spot(o))}">${SITE.esc(SITE.place(o))}</a>`; $('share').onclick = () => { const it = o; SITE.share(it.title, SITE.page(it.id), `/photo.html?id=${it.id}`, t => { $('msg').textContent = t; }); }; $('about').textContent = o.description; $('word').innerHTML = o.kind === 'street_art' ? [o.artist && T('Artist: {name}', { name: SITE.esc(o.artist) }), SITE.THEMES[o.theme] && T(SITE.THEMES[o.theme])].filter(Boolean).join('<br>') : [o.word && `<a href="/map.html?word=${encodeURIComponent(o.word)}">${SITE.esc(o.word)}</a>`, SITE.USES[o.purpose] && T(SITE.USES[o.purpose])].filter(Boolean).join(': ');
    $('by').href = o.author_id ? `/author.html?id=${o.author_id}` : ''; if (!o.author_id) $('by').removeAttribute('href'); $('by').innerHTML = o.author_name || o.author_avatar ? `<i></i><span>${o.author_name ? SITE.esc(T('Photo by {name}', { name: o.author_name })) : ''}</span>` : ''; if ($('by').firstChild && !AVATAR.put($('by').firstChild, o.author_avatar, true)) $('by').firstChild.remove(); $('onmap').href = `/map.html?id=${o.id}`;
    $('empty').hidden = true; $('one').hidden = false; paint(); alike(o);
    if (!session) return;
    const id = o.id, { data } = await db.from('likes').select('find_id').eq('find_id', id);
    if (o.id === id && data?.length) { liked = true; paint(); }
    const mine = await db.from('saves').select('find_id').eq('find_id', id); if (o.id === id && mine.data?.length) { saved = true; paint(); }
  };
  const random = () => {
    const pool = covers.length > 1 && o ? covers.filter(x => x.id !== o.id) : covers;
    return pool[Math.floor(Math.random() * pool.length)];
  };
  const like = async () => {
    if (busy) return;
    if (!session) { try { sessionStorage.setItem(KEY, o.id); } catch {} $('msg').textContent = T('Opening Google sign-in, so each person counts once.'); history.replaceState(null, '', `/photo.html?id=${o.id}`); signIn(); return; }
    busy = true; const it = o, was = liked;
    const { error } = was ? await db.from('likes').delete().eq('find_id', it.id) : await db.from('likes').insert({ find_id: it.id });
    busy = false;
    if (error && error.code !== '23505') { $('msg').textContent = T('Your like was not saved. Try again.'); return; }
    if (!error) it.likes += was ? -1 : 1;
    if (o === it) { liked = !was; paint(); }
  };
  const keep = async () => {
    if (saving) return;
    if (!session) { try { sessionStorage.setItem('save-after-sign-in', o.id); } catch {} history.replaceState(null, '', `/photo.html?id=${o.id}`); signIn(); return; }
    saving = true; const it = o, was = saved, { error } = was ? await db.from('saves').delete().eq('find_id', it.id) : await db.from('saves').insert({ find_id: it.id }); saving = false;
    if (error && error.code !== '23505') { $('msg').textContent = T('It was not saved. Try again.'); return; }
    if (o === it) { saved = !was; $('msg').textContent = ''; paint(); }
  };
  LIKES.twice($('pic'), () => { LIKES.pop($('pic').parentNode); if (!liked) like(); });
  $('like').onclick = like; $('keep').onclick = keep; $('next').onclick = () => { const n = random(); if (n) show(n); };
  if (q.has('random') && !covers.length) { say(T('No covers have been published yet, so there is nothing to pick from. Come back soon.')); return; }
  const first = q.has('random') ? random() : all.find(x => x.id === (q.get('id') || location.pathname.match(/^\/c\/([0-9a-f-]{36})/)?.[1]));
  if (!first) { say(T('This photograph is not on the site. It may have been removed.')); return; }
  await show(first);
  let wanted = null; try { wanted = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch {}
  let later = null; try { later = sessionStorage.getItem('save-after-sign-in'); sessionStorage.removeItem('save-after-sign-in'); } catch {}
  if (session && later === o.id && !saved) keep();
  if (session && wanted === o.id && !liked) like();
})();
