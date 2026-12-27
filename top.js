(async () => {
  const list = document.getElementById('top'), empty = document.getElementById('empty'), e = SITE.esc;
  let items;
  try { items = (await SITE.finds()).filter(o => o.likes > 0).sort((a, b) => b.likes - a.likes); } catch { empty.textContent = 'The photographs did not load. Reload the page to try again.'; return; }
  const show = kind => {
    const top = items.filter(o => o.kind === kind).slice(0, 50);
    empty.hidden = !!top.length;
    empty.textContent = kind === 'manhole' ? 'No cover has a like yet. Yours can be the first.' : 'No street art has a like yet. Yours can be the first.';
    // Equal totals share a place.
    list.innerHTML = top.map(o => `<li><b>${top.findIndex(x => x.likes === o.likes) + 1}</b><a href="/photo.html?id=${e(o.id)}"><img loading="lazy" src="${e(SITE.photo(o.thumb_path))}" alt=""><span><strong>${e(o.title)}</strong>${e(o.city)}, ${e(o.country)}<br>${SITE.count(o.likes)}</span></a></li>`).join('');
  };
  document.querySelectorAll('[name=kind]').forEach(r => r.addEventListener('change', () => show(r.value)));
  show('manhole');
})();
