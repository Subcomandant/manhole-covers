(async () => {
  const $ = id => document.getElementById(id), id = new URLSearchParams(location.search).get('id'), grid = $('grid'); let mine;
  try { mine = (await SITE.finds()).filter(o => id && o.author_id === id); } catch { $('empty').textContent = T('The photographs did not load. Reload the page to try again.'); return; }
  if (!mine.length) { $('empty').textContent = T('There is no page for this author. The name may have been removed.'); return; }
  const { author_name: name, author_avatar: face } = mine[0]; $('name').textContent = name; document.title = `${name} | Manhole Covers Around the World`;
  if (!AVATAR.put($('face'), face)) $('face').remove();
  const likes = mine.reduce((s, o) => s + o.likes, 0); $('sum').textContent = [T('Photographs: {n}', { n: mine.length }), likes && T('Likes: {n}', { n: likes })].filter(Boolean).join(LANG === 'zh' || LANG === 'ja' ? '，' : ', ');
  $('onmap').href = `/map.html?author=${id}`; $('acts').hidden = false; $('empty').remove(); grid.innerHTML = mine.map(o => SITE.card(o, true)).join(''); VIEWER.attach(grid, mine);
})();
