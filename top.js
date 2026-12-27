(async () => {
  const list = document.getElementById('top'), empty = document.getElementById('empty'), e = SITE.esc;
  let items, all;
  try { all = await SITE.finds(); items = all.filter(o => o.likes > 0).sort((a, b) => b.likes - a.likes); } catch { empty.textContent = T('The photographs did not load. Reload the page to try again.'); return; }
  // Only authors who show a name. Equal totals share a place.
  const authors = () => {
    const by = $order.value, m = new Map();
    for (const o of all) if (o.author_id) { const a = m.get(o.author_id) || { o, n: 0, likes: 0, towns: new Set() }; a.n++; a.likes += o.likes; a.towns.add(`${o.city.trim().toLowerCase()}|${SITE.land.code(o.country) || o.country}`); m.set(o.author_id, a); }
    const l = [...m.values()].map(a => ({ ...a, cities: a.towns.size })).sort((a, b) => b[by] - a[by] || b.likes - a.likes || b.n - a.n).slice(0, 100);
    empty.hidden = !!l.length; empty.textContent = T('No author shows a name yet. Add yours in your account.');
    list.innerHTML = l.map(a => `<li><b>${l.findIndex(x => x[by] === a[by]) + 1}</b><a class="person" href="/author.html?id=${e(a.o.author_id)}"><i>${a.o.author_avatar ? `<img data-big data-face="${e(a.o.author_avatar)}" alt="">` : ''}</i><span><strong>${e(a.o.author_name)}</strong>${T('Likes: {n}', { n: a.likes })}<br>${T('Photographs: {n}', { n: a.n })}<br>${T('Cities: {n}', { n: a.cities })}</span></a></li>`).join(''); AVATAR.fill(list);
  };
  const $order = document.getElementById('order'); $order.addEventListener('change', authors);
  const show = kind => {
    document.getElementById('orderbox').hidden = kind !== 'authors'; if (kind === 'authors') { authors(); return; }
    const top = items.filter(o => o.kind === kind).slice(0, 50);
    empty.hidden = !!top.length;
    empty.textContent = T(kind === 'manhole' ? 'No cover has a like yet. Yours can be the first.' : 'No street art has a like yet. Yours can be the first.');
    // Equal totals share a place.
    list.innerHTML = top.map(o => `<li><b>${top.findIndex(x => x.likes === o.likes) + 1}</b><a href="/photo.html?id=${e(o.id)}"><img loading="lazy" src="${e(SITE.photo(o.thumb_path))}" alt=""><span><strong>${e(o.title)}</strong>${e(SITE.place(o))}<br>${SITE.count(o.likes)}</span></a>${SITE.by(o)}</li>`).join(''); AVATAR.fill(list);
  };
  document.querySelectorAll('[name=kind]').forEach(r => r.addEventListener('change', () => show(r.value)));
  show('manhole');
})();
