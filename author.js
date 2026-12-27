(async () => {
  const $ = id => document.getElementById(id), id = new URLSearchParams(location.search).get('id'), grid = $('grid'); let mine;
  try { mine = (await SITE.finds()).filter(o => id && o.author_id === id); } catch { $('empty').textContent = T('The photographs did not load. Reload the page to try again.'); return; }
  if (!mine.length) { $('empty').textContent = T('There is no page for this author. The name may have been removed.'); return; }
  const { author_name: name, author_avatar: face } = mine[0]; $('name').textContent = name; document.title = `${name} | Manhole Covers Around the World`;
  if (!AVATAR.put($('face'), face)) $('face').remove();
  const likes = mine.reduce((s, o) => s + o.likes, 0); $('sum').textContent = [T('Photographs: {n}', { n: mine.length }), likes && T('Likes: {n}', { n: likes })].filter(Boolean).join(LANG === 'zh' || LANG === 'ja' ? '，' : ', ');
  $('onmap').href = `/map.html?author=${id}`; $('acts').hidden = false; $('empty').remove(); grid.innerHTML = mine.map(o => SITE.card(o, true)).join(''); VIEWER.attach(grid, mine);
  // Following. Your own page has no button.
  const b = $('follow'), msg = $('msg'), { data: { session } } = await db.auth.getSession(); let on = false, busy = false;
  if (session) { const [p, f] = await Promise.all([db.from('profiles').select('public_id').eq('id', session.user.id).single(), db.from('follows').select('author_id').eq('author_id', id)]); if (p.data?.public_id === id) return; on = !!f.data?.length; }
  const paint = () => { b.textContent = T(on ? 'You follow' : 'Follow'); b.setAttribute('aria-pressed', on); b.hidden = false; };
  b.onclick = async () => {
    if (busy) return; if (!session) { try { sessionStorage.setItem('follow-after-sign-in', id); } catch {} signIn(); return; }
    busy = true; msg.textContent = ''; const { error } = on ? await db.from('follows').delete().eq('author_id', id) : await db.from('follows').insert({ author_id: id }); busy = false;
    if (error && error.code !== '23505') { msg.textContent = T('It did not work. Try again.'); return; } on = !on; ME.fresh(); paint();
  };
  paint(); let want = null; try { want = sessionStorage.getItem('follow-after-sign-in'); sessionStorage.removeItem('follow-after-sign-in'); } catch {}
  if (session && want === id && !on) b.click();
})();
