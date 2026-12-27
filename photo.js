(async () => {
  const q = new URLSearchParams(location.search), KEY = 'like-after-sign-in';
  const say = t => { $('one').hidden = true; $('empty').hidden = false; $('empty').textContent = t; };
  let all, o, liked = false, busy = false;
  try { all = await SITE.finds(); } catch { say(T('The photograph did not load. Reload the page to try again.')); return; }
  const covers = all.filter(x => x.kind === 'manhole');
  const { data: { session } } = await db.auth.getSession();
  const paint = () => {
    $('like').textContent = T(liked ? 'Liked' : 'Like'); $('like').setAttribute('aria-pressed', liked);
    $('count').textContent = o.likes ? SITE.count(o.likes) : T('No likes yet');
  };
  // Same casting first, then covers that only look alike.
  const alike = async it => {
    $('alike').hidden = true; if (it.kind !== 'manhole') return;
    let m; try { m = await SITE.similar([it.id]); } catch { return; }
    if (o !== it) return;
    const found = m.map(x => ({ x, f: all.find(f => f.id === x.with) })).filter(p => p.f).slice(0, 12); if (!found.length) return;
    const same = found.filter(p => p.x.score >= SITE.SAME), far = [...new Set(same.map(p => p.f).filter(f => SITE.land.show(f.country) !== SITE.land.show(it.country)).map(f => SITE.land.show(f.country)))];
    $('alikeh').textContent = far.length ? T('This design also turns up elsewhere: {places}', { places: far.join(', ') }) : T(same.length ? 'This design turns up elsewhere' : 'Covers that look similar');
    $('alikep').textContent = T(same.length ? 'Matched by the pattern in the photographs, so it can be wrong now and then.' : 'The pattern is close, but probably not the same casting.');
    $('alikemap').href = `/map.html?like=${it.id}`; $('alikes').innerHTML = found.map(p => SITE.card(p.f)).join(''); VIEWER.attach($('alikes'), found.map(p => p.f)); $('alike').hidden = false;
  };
  const show = async next => {
    o = next; liked = false; $('msg').textContent = '';
    history.replaceState(null, '', `/photo.html?id=${o.id}`); document.title = `${o.title} | Manhole Covers Around the World`;
    $('pic').src = SITE.photo(o.photo_path); $('pic').alt = `${o.title}, ${o.city}`;
    $('title').textContent = o.title; $('place').textContent = SITE.place(o); $('about').textContent = o.description; $('word').innerHTML = [o.word && `<a href="/map.html?word=${encodeURIComponent(o.word)}">${SITE.esc(o.word)}</a>`, SITE.USES[o.purpose] && T(SITE.USES[o.purpose])].filter(Boolean).join(': ');
    $('by').innerHTML = o.author_name || o.author_avatar ? `${AVATAR.svg(o.author_avatar)}<span>${o.author_name ? SITE.esc(T('Photo by {name}', { name: o.author_name })) : ''}</span>` : ''; $('onmap').href = `/map.html?id=${o.id}`;
    $('empty').hidden = true; $('one').hidden = false; paint(); alike(o);
    if (!session) return;
    const id = o.id, { data } = await db.from('likes').select('find_id').eq('find_id', id);
    if (o.id === id && data?.length) { liked = true; paint(); }
  };
  const random = () => {
    const pool = covers.length > 1 && o ? covers.filter(x => x.id !== o.id) : covers;
    return pool[Math.floor(Math.random() * pool.length)];
  };
  const like = async () => {
    if (busy) return;
    if (!session) { try { sessionStorage.setItem(KEY, o.id); } catch {} $('msg').textContent = T('Opening Google sign-in, so each person counts once.'); signIn(); return; }
    busy = true; const it = o, was = liked;
    const { error } = was ? await db.from('likes').delete().eq('find_id', it.id) : await db.from('likes').insert({ find_id: it.id });
    busy = false;
    if (error && error.code !== '23505') { $('msg').textContent = T('Your like was not saved. Try again.'); return; }
    if (!error) it.likes += was ? -1 : 1;
    if (o === it) { liked = !was; paint(); }
  };
  $('like').onclick = like; $('next').onclick = () => { const n = random(); if (n) show(n); };
  if (q.has('random') && !covers.length) { say(T('No covers have been published yet, so there is nothing to pick from. Come back soon.')); return; }
  const first = q.has('random') ? random() : all.find(x => x.id === q.get('id'));
  if (!first) { say(T('This photograph is not on the site. It may have been removed.')); return; }
  await show(first);
  let wanted = null; try { wanted = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch {}
  if (session && wanted === o.id && !liked) like();
})();
