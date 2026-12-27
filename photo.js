(async () => {
  const q = new URLSearchParams(location.search), KEY = 'like-after-sign-in';
  const say = t => { $('one').hidden = true; $('empty').hidden = false; $('empty').textContent = t; };
  let all, o, liked = false, busy = false;
  try { all = await SITE.finds(); } catch { say('The photograph did not load. Reload the page to try again.'); return; }
  const covers = all.filter(x => x.kind === 'manhole');
  const { data: { session } } = await db.auth.getSession();
  const paint = () => {
    $('like').textContent = liked ? 'Liked' : 'Like'; $('like').setAttribute('aria-pressed', liked);
    $('count').textContent = o.likes ? SITE.count(o.likes) : 'No likes yet';
  };
  const show = async next => {
    o = next; liked = false; $('msg').textContent = '';
    history.replaceState(null, '', `/photo.html?id=${o.id}`); document.title = `${o.title} | Manhole Covers Around the World`;
    $('pic').src = SITE.photo(o.photo_path); $('pic').alt = `${o.title}, ${o.city}`;
    $('title').textContent = o.title; $('place').textContent = `${o.city}, ${o.country}`; $('about').textContent = o.description;
    $('by').textContent = o.author_name ? `Photo by ${o.author_name}` : ''; $('onmap').href = `/map.html?id=${o.id}`;
    $('empty').hidden = true; $('one').hidden = false; paint();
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
    if (!session) { try { sessionStorage.setItem(KEY, o.id); } catch {} $('msg').textContent = 'Opening Google sign-in, so each person counts once.'; signIn(); return; }
    busy = true; const it = o, was = liked;
    const { error } = was ? await db.from('likes').delete().eq('find_id', it.id) : await db.from('likes').insert({ find_id: it.id });
    busy = false;
    if (error && error.code !== '23505') { $('msg').textContent = 'Your like was not saved. Try again.'; return; }
    if (!error) it.likes += was ? -1 : 1;
    if (o === it) { liked = !was; paint(); }
  };
  $('like').onclick = like; $('next').onclick = () => { const n = random(); if (n) show(n); };
  if (q.has('random') && !covers.length) { say('No covers have been published yet, so there is nothing to pick from. Come back soon.'); return; }
  const first = q.has('random') ? random() : all.find(x => x.id === q.get('id'));
  if (!first) { say('This photograph is not on the site. It may have been removed.'); return; }
  await show(first);
  let wanted = null; try { wanted = sessionStorage.getItem(KEY); sessionStorage.removeItem(KEY); } catch {}
  if (session && wanted === o.id && !liked) like();
})();
