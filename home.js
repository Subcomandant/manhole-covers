(async () => {
  const grid = document.getElementById('grid'), empty = document.getElementById('empty'), e = SITE.esc;
  try {
    const items = await SITE.finds(grid.dataset.kind);
    if (!items.length) return;
    empty.remove();
    grid.innerHTML = items.map(o => `<a href="/map.html?id=${e(o.id)}"><img loading="lazy" src="${e(SITE.photo(o.thumb_path))}" alt=""><strong>${e(o.title)}</strong>${e(o.city)}, ${e(o.country)}</a>`).join('');
  } catch { empty.textContent = 'The photographs did not load. Reload the page to try again.'; }
})();
