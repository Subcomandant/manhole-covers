/* The gallery fills itself from data/archive-manifest.json once photographs are published. */
(async () => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  try {
    const { items = [] } = await fetch('/archive-manifest.json').then(r => r.json());
    if (!items.length) return;
    document.getElementById('empty').remove();
    document.getElementById('grid').innerHTML = items.map(o => `<a href="/map.html?id=${encodeURIComponent(o.id)}"><img loading="lazy" src="${esc(o.thumbnail || o.image)}" alt="${esc(o.title || 'Manhole cover')}"><strong>${esc(o.title || 'Manhole cover')}</strong>${esc([o.city, o.country].filter(Boolean).join(', '))}</a>`).join('');
  } catch { /* the page stays readable without the list */ }
})();
