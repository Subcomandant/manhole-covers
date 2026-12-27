(async () => {
  const grid = document.getElementById('grid'), empty = document.getElementById('empty');
  try {
    const items = await SITE.finds(grid.dataset.kind);
    if (!items.length) return;
    empty.remove();
    grid.innerHTML = items.map(SITE.card).join('');
  } catch { empty.textContent = 'The photographs did not load. Reload the page to try again.'; }
})();
