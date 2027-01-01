// Builds the published site: the files of this repository plus a page for every photograph and place.
// Runs on GitHub on every change and once an hour. Nothing people upload is written into the repository.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import crypto from 'node:crypto';
const HOME = 'https://manholecoversaroundtheworld.com', OUT = process.env.OUT || 'out', CARDS = process.env.CARDS || 'cards', LIVE = process.env.LIVE || HOME;
const flag = (k, v) => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); console.log(k, v); };

const box = vm.createContext({ LANG: 'en', Intl, URLSearchParams, URL, fetch, console, T: s => s });
box.window = box; vm.runInContext(fs.readFileSync('config.js', 'utf8') + ';window.SITE = SITE', box); const SITE = box.SITE;
if (process.env.API) SITE.url = process.env.API;
const all = await SITE.finds(); if (!Array.isArray(all) || !all.length) throw new Error('no photographs came back');

const mark = crypto.createHash('sha256').update((process.env.GITHUB_SHA || '') + JSON.stringify(all.map(o => ({ ...o, likes: 0, author_avatar: '' })))).digest('hex');
if (process.env.GITHUB_EVENT_NAME === 'schedule') {
  const now = await fetch(`${LIVE}/pages.txt?${Date.now()}`).then(r => r.ok ? r.text() : '').catch(() => '');
  if (now.trim() === mark) { flag('changed', 'false'); process.exit(0); }
}
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(`${OUT}/c`, { recursive: true }); fs.mkdirSync(`${OUT}/places`, { recursive: true }); fs.mkdirSync(CARDS, { recursive: true });
const SKIP = new Set(['.git', '.github', 'node_modules', 'pages-build.mjs', 'archive-manifest.json', path.basename(OUT), path.basename(CARDS), 'package.json', 'package-lock.json']);
for (const f of fs.readdirSync('.')) if (!SKIP.has(f)) fs.cpSync(f, `${OUT}/${f}`, { recursive: true });
const put = (f, s) => { fs.mkdirSync(path.dirname(`${OUT}/${f}`), { recursive: true }); fs.writeFileSync(`${OUT}/${f}`, s); };
const once = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`expected once: ${a}`); return s.replace(a, () => b); };
put('config.js', once(fs.readFileSync('config.js', 'utf8'), 'SITE.PAGES = false;', 'SITE.PAGES = true;')); SITE.PAGES = true;
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.html')) { const s = fs.readFileSync(`${OUT}/${f}`, 'utf8'); put(f, s.replaceAll('href="/place.html"', 'href="/places/index.html"')); }

// A changed script or style gets a new address, so a browser never mixes yesterday's file with today's.
const code = fs.readdirSync(OUT).filter(f => /\.(js|css)$/.test(f)).sort();
const V = crypto.createHash('sha256').update(code.map(f => f + fs.readFileSync(`${OUT}/${f}`, 'utf8')).join('\0')).digest('hex').slice(0, 10);
for (const f of fs.readdirSync(OUT)) if (f.endsWith('.html')) put(f, fs.readFileSync(`${OUT}/${f}`, 'utf8').replace(/(src|href)="\/([\w.-]+\.(?:js|css))"/g, (_, k, p) => `${k}="/${p}?v=${V}"`));
put('prefs.js', once(fs.readFileSync(`${OUT}/prefs.js`, 'utf8'), '/lang-${lang}.js"', '/lang-${lang}.js?v=' + V + '"'));
for (const f of ['like.js', 'avatar.js']) put(f, once(fs.readFileSync(`${OUT}/${f}`, 'utf8'), '`/${f}.js`', '`/${f}.js?v=' + V + '`'));

const e = SITE.esc, short = (s, n) => { s = s.replace(/\s+/g, ' ').trim(); return s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, '')}…`; };
const page = (base, { title, text, url, image, body: [a, b] }) => {
  let s = fs.readFileSync(`${OUT}/${base}`, 'utf8');
  const meta = (k, v) => { const r = new RegExp(`(<meta (?:name|property)="${k}" content=")[^"]*`); if (!r.test(s)) throw new Error(`${base}: ${k}`); s = s.replace(r, (_, p) => p + e(v)); };
  s = s.replace(/<title>[^<]*/, () => `<title>${e(title)} | Manhole Covers Around the World`).replace(/(<link rel="canonical" href=")[^"]*/, (_, p) => p + HOME + url);
  meta('description', text); meta('og:title', title); meta('og:description', text); meta('og:url', HOME + url); meta('og:image', image);
  if (image.includes('/c/')) s = once(s, '<meta name="twitter:card"', '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card"');
  return once(s, a, b);
};

// The picture a messenger shows: the photograph on a wide field of its own colours. Kept between runs, so each photograph is downloaded once.
const { default: sharp } = await import('sharp').catch(() => ({ default: null }));
const card = async o => {
  const f = `${CARDS}/${o.id}-${crypto.createHash('md5').update(o.photo_path).digest('hex').slice(0, 8)}.jpg`;
  if (!fs.existsSync(f)) {
    if (!sharp) throw new Error('sharp is missing');
    const r = await fetch(SITE.photo(o.photo_path)); if (!r.ok) throw new Error(`photo ${r.status}`); const src = Buffer.from(await r.arrayBuffer());
    const back = await sharp(src).resize(1200, 630, { fit: 'cover' }).blur(38).modulate({ brightness: .5 }).toBuffer(), front = await sharp(src).resize(1160, 590, { fit: 'inside' }).toBuffer();
    fs.writeFileSync(f, await sharp(back).composite([{ input: front }]).jpeg({ quality: 80 }).toBuffer());
  }
  fs.copyFileSync(f, `${OUT}/c/${o.id}.jpg`); return f;
};
const kept = new Set(), urls = [];
for (const o of all) {
  if (!/^[0-9a-f-]{36}$/.test(o.id)) throw new Error('odd id');
  let image = `${HOME}/share.png`; try { kept.add(path.basename(await card(o))); image = `${HOME}/c/${o.id}.jpg`; } catch (x) { console.log('no picture for', o.id, x.message); }
  const kind = o.kind === 'manhole' ? 'Manhole cover' : 'Street art', place = SITE.place(o), title = o.title.includes(o.city) ? o.title : `${o.title}, ${o.city}`, url = SITE.page(o.id);
  const text = short(`${kind} in ${place}.${o.description ? ` ${o.description}` : ''}${o.author_name ? ` Photo by ${o.author_name}.` : ''}`, 280);
  put(url.slice(1), page('photo.html', { title, text, url, image, body: ['<div id="empty" role="status">Loading…</div>', `<div id="empty" class="still-copy" role="status"><h1>${e(o.title)}</h1><img src="${e(SITE.photo(o.photo_path))}" alt="${e(`${kind}, ${place}`)}"><p>${e(text)}</p><p><a href="${e(SITE.where(SITE.spot(o)))}">${e(place)}</a></p></div>`] }));
  urls.push(url);
}
// Pictures of photographs that left the site are forgotten.
for (const f of fs.readdirSync(CARDS)) if (!kept.has(f)) fs.unlinkSync(`${CARDS}/${f}`);

const spots = SITE.spots(all), pic = o => fs.existsSync(`${OUT}/c/${o.id}.jpg`) ? `${HOME}/c/${o.id}.jpg` : `${HOME}/share.png`, best = l => [...l].sort((a, b) => b.likes - a.likes)[0];
const links = l => `<ul>${l.map(o => `<li><a href="${e(SITE.page(o.id))}">${e(o.title)}</a>, ${e(o.city)}</li>`).join('')}</ul>`;
const place = (at, title, text, list, inner) => { const url = SITE.where(at); let s = page('place.html', { title, text, url, image: pic(best(list)), body: ['<div id="spots"></div>', `<div id="spots">${inner}</div>`] }); if (at) { s = once(s, '<h1 id="name">Cities and countries</h1>', `<h1 id="name">${e(title.replace(/^.*? (?:of|in) /, ''))}</h1>`); s = once(s, '<p id="sub">Pick a place to see its covers and street art.</p>', `<p id="sub">${e(text)}</p>`); } put(decodeURIComponent(url).slice(1), s); urls.push(url); };
const what = l => [...new Set(l.map(o => o.kind))].sort().map(k => k === 'manhole' ? 'Manhole covers' : 'Street art').join(' and ').replace('and Street', 'and street');
for (const l of spots) {
  const list = l.towns.flatMap(t => t.list), towns = `<ul>${l.towns.map(t => `<li><a href="${e(SITE.where(t.key))}">${e(t.name)}</a> (${t.list.length})</li>`).join('')}</ul>`;
  place(l.key, `${what(list)} of ${l.name}`, `${what(list)} photographed in ${l.name}: ${short(l.towns.map(t => t.name).join(', '), 160)}. Each one is on the map.`, list, towns);
  for (const t of l.towns) place(t.key, `${what(t.list)} of ${t.name}, ${l.name}`, `${what(t.list)} photographed in ${t.name}, ${l.name}. Photographs: ${t.list.length}. Each one is on the map.`, t.list, links(t.list));
}
place('', 'Cities and countries', 'Manhole covers and street art by city and country.', all, spots.map(l => `<h2><a href="${e(SITE.where(l.key))}">${e(l.name)}</a></h2><ul>${l.towns.map(t => `<li><a href="${e(SITE.where(t.key))}">${e(t.name)}</a> (${t.list.length})</li>`).join('')}</ul>`).join(''));
put('sitemap.xml', once(fs.readFileSync('sitemap.xml', 'utf8').replace(`<url><loc>${HOME}/place.html</loc></url>`, ''), '</urlset>', `${urls.map(u => `<url><loc>${HOME}${e(u)}</loc></url>`).join('')}</urlset>`));
put('pages.txt', mark); console.log(`${all.length} photographs, ${urls.length} pages`); flag('changed', 'true');
