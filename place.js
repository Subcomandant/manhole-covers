(async () => {
  const $ = id => document.getElementById(id), e = SITE.esc, q = new URLSearchParams(location.search), box = $('spots');
  let at = q.get('at'); if (at === null) { const m = location.pathname.match(/^\/places\/(.+?)(?:\.html)?$/); try { at = m ? decodeURIComponent(m[1]) : ''; } catch { at = ''; } }
  at = at.toLowerCase().replace(/^\/+|\/+$/g, '');
  let all; try { all = await SITE.finds(); } catch { if (!box.children.length) $('empty').textContent = T('The photographs did not load. Reload the page to try again.'); return; }
  const spots = SITE.spots(all), here = all.filter(o => { const s = SITE.spot(o); return s === at || s.split('/')[0] === at; });
  $('empty').hidden = true;
  const list = lands => lands.map(l => `<section class="land"><h2><a href="${SITE.where(l.key)}">${e(l.name)}</a></h2><ul>${l.towns.map(t => `<li><a href="${SITE.where(t.key)}"><img loading="lazy" src="${e(SITE.photo(t.list[0].thumb_path))}" alt=""><span>${e(t.name)}</span><small>${t.list.length}</small></a></li>`).join('')}</ul></section>`).join('');
  if (!at) { box.innerHTML = list(spots); return; }
  if (!here.length) { $('name').textContent = T('Cities and countries'); $('empty').hidden = false; $('empty').textContent = T('Nothing from here has been published yet.'); box.innerHTML = list(spots); return; }
  const land = spots.find(l => l.key === at.split('/')[0]), town = land.towns.find(t => t.key === at), name = town ? `${town.name}, ${land.name}` : land.name;
  $('name').textContent = name; document.title = `${name} | Manhole Covers Around the World`; $('sub').textContent = `${T('Photographs: {n}', { n: here.length })}`;
  const words = [...new Map(here.filter(o => o.word).map(o => [o.word.trim().toLowerCase(), o.word.trim()])).values()], part = (k, h) => { const l = here.filter(o => o.kind === k); return l.length ? `<section><h2>${T(h)}</h2><div class="grid" data-k="${k}">${l.map(o => SITE.card(o)).join('')}</div></section>` : ''; };
  box.innerHTML = `<div class="acts"><a class="btn" href="/map.html?town=${encodeURIComponent(at)}">${T('See it on the map')}</a><button class="btn dark" id="share" type="button">${T('Share')}</button></div><p id="shared" role="status"></p>${!town && land.towns.length > 1 ? list([land]).replace(/<h2>.*?<\/h2>/, '') : ''}${part('manhole', 'Manhole covers')}${part('street_art', 'Street art')}${words.length ? `<section><h2>${T('Lettering on the covers here')}</h2><p>${words.map(w => `<a href="/map.html?word=${encodeURIComponent(w)}">${e(w)}</a>`).join(', ')}</p></section>` : ''}<p class="more">${town ? `<a href="${SITE.where(land.key)}">${e(land.name)}</a> &nbsp; ` : ''}<a href="${SITE.where('')}">${T('All cities and countries')}</a></p>`;
  box.querySelectorAll('.grid').forEach(g => VIEWER.attach(g, here.filter(o => o.kind === g.dataset.k)));
  $('share').onclick = () => SITE.share(name, SITE.where(at), `/place.html?at=${encodeURIComponent(at)}`, t => { $('shared').textContent = t; });
})();
