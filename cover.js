/* Draws an invented cast-iron cover. Opacity is height; the SVG lighting filter turns it into relief. */
const COVER = (() => {
  const pt = (r, a) => `${(500 + r * Math.cos(a)).toFixed(1)},${(500 + r * Math.sin(a)).toFixed(1)}`;
  const T = Math.PI * 2;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const ring = (r, w, o = 1) => `<circle cx="500" cy="500" r="${r}" fill="none" stroke="#fff" stroke-width="${w}" opacity="${o}"/>`;
  const around = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n * T, i)).join('');
  const bands = {
    ribs: (a, b, n) => around(n, t => `<path d="M${pt(a, t)}L${pt(b, t)}" stroke="#fff" stroke-width="${Math.min(13, a * T / n * .45)}"/>`),
    studs: (a, b, n) => { const rows = Math.max(1, Math.round((b - a) / 34)); let s = ''; for (let k = 0; k < rows; k++) { const r = a + (k + .5) * (b - a) / rows; const m = Math.round(r * T / 38); s += around(m, t => { const [x, y] = pt(r, t + (k % 2) * T / m / 2).split(','); return `<circle cx="${x}" cy="${y}" r="9.5"/>`; }); } return s; },
    petals: (a, b, n) => { const m = Math.max(6, Math.round(n / 4)), h = T / m / 2; return around(m, t => `<path d="M${pt(a, t)}Q${pt((a + b) / 2, t + h * 1.25)} ${pt(b, t)}Q${pt((a + b) / 2, t - h * 1.25)} ${pt(a, t)}Z" fill="none" stroke="#fff" stroke-width="9"/>${b - a > 60 ? `<path d="M${pt(a + 20, t)}L${pt(b - 24, t)}" stroke="#fff" stroke-width="8"/>` : ''}`); },
    zigzag: (a, b, n) => { const m = Math.round(n / 2) * 2; const line = (p, q) => `<path d="M${Array.from({ length: m }, (_, i) => pt(i % 2 ? p : q, i / m * T)).join('L')}Z" fill="none" stroke="#fff" stroke-width="10" stroke-linejoin="round"/>`; const mid = (a + b) / 2; return line(a, mid) + line(mid, b); },
    bricks: (a, b, n) => { const rows = Math.max(1, Math.round((b - a) / 32)), h = (b - a) / rows; let s = ''; for (let k = 0; k < rows; k++) { const r = a + (k + .5) * h, m = Math.round(r * T / 74); s += around(m, t => { const o = (k % 2) * T / m / 2, w = T / m * .8; return `<path d="M${pt(r, t + o)}A${r} ${r} 0 0 1 ${pt(r, t + o + w)}" fill="none" stroke="#fff" stroke-width="${h * .62}"/>`; }); } return s; },
    waves: (a, b, n) => { const rows = Math.max(1, Math.round((b - a) / 34)), m = Math.max(8, Math.round(n / 2)); let s = ''; for (let k = 0; k < rows; k++) { const r = a + (k + .5) * (b - a) / rows, h = (b - a) / rows * .3; s += `<path d="M${Array.from({ length: 240 }, (_, i) => { const t = i / 240 * T; return pt(r + h * Math.sin(t * m + k * Math.PI), t); }).join('L')}Z" fill="none" stroke="#fff" stroke-width="9"/>`; } return s; }
  };
  const METALS = { iron: ['#ffbf73', '#4fa3a6', '#ffd9a0'], steel: ['#d5dfe2', '#7d95a6', '#ffffff'], patina: ['#a9f5d2', '#5fc0b4', '#dcffee'] };
  const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  // Short lettering is repeated so that it goes all the way round.
  const letters = words => {
    const one = words.map(w => w.trim().toLocaleUpperCase()).filter(Boolean).map(w => `${w} ✦ `).join(''); if (!one) return ['', 59];
    const wide = [...one].reduce((s, c) => s + (/[\u3000-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(c) ? 1.7 : 1), 0), k = Math.max(1, Math.round(33 / wide));
    return [one.repeat(k), Math.min(59, Math.round(59 * 40 / (wide * k)))];
  };
  let nth = 0;
  const draw = (svg, { words = ['MANHOLE COVERS AROUND THE WORLD'], outer, inner, emblem = '', metal = 'iron', split, n = 28, k = 6 }) => {
    const [text, size] = letters(words), [warm, cool, wet] = METALS[metal], shape = emblem && typeof EMBLEMS !== 'undefined' && EMBLEMS[emblem], core = shape ? 168 : 100, cut = shape ? 262 : split || 228;
    const middle = shape ? `<g transform="translate(500 500) scale(.54) translate(-256 -256)"><path d="${shape}"/></g>` : `<path d="M${Array.from({ length: k * 2 }, (_, i) => pt(i % 2 ? 34 : 76, i / (k * 2) * T - T / 4)).join('L')}Z"/>`;
    const id = ++nth;
    svg.innerHTML = `<defs>
      <path id="arc${id}" d="M500,500m-398,0a398,398 0 1,1 796,0a398,398 0 1,1 -796,0"/>
      <filter id="iron${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="7" result="n"/>
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .22 0 0 0 0" result="g"/>
        <feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b"/>
        <feComposite in="b" in2="g" operator="arithmetic" k2=".9" k3=".16" result="h"/>
        <feDiffuseLighting in="h" surfaceScale="13" diffuseConstant=".95" lighting-color="${warm}" result="warm"><fePointLight x="60" y="-60" z="330"/></feDiffuseLighting>
        <feDiffuseLighting in="h" surfaceScale="11" diffuseConstant=".5" lighting-color="${cool}" result="cool"><feDistantLight azimuth="35" elevation="28"/></feDiffuseLighting>
        <feSpecularLighting in="h" surfaceScale="9" specularConstant=".75" specularExponent="22" lighting-color="${wet}" result="wet"><fePointLight x="120" y="0" z="260"/></feSpecularLighting>
        <feComposite in="warm" in2="cool" operator="arithmetic" k2=".62" k3=".5" result="l"/>
        <feComposite in="l" in2="wet" operator="arithmetic" k2="1" k3=".7" result="m"/>
        <feComposite in="m" in2="SourceAlpha" operator="in"/>
      </filter></defs>
      <circle cx="500" cy="500" r="492" fill="#0b1719"/>
      <g filter="url(#iron${id})" fill="#fff"><circle cx="500" cy="500" r="476" opacity=".5"/>
      ${ring(463, 22)}${ring(368, 9)}${ring(cut, 10)}${ring(core, 9)}
      ${text ? `<text font-family="Archivo,Arial,sans-serif" font-weight="850" font-size="${size}" style="font-stretch:112%" dominant-baseline="central"><textPath href="#arc${id}" textLength="2478" lengthAdjust="spacing">${esc(text)}</textPath></text>` : ''}
      ${bands[outer](cut + 20, 350, n * 2)}${bands[inner](core + 18, cut - 18, shape ? n * 1.5 : n)}${middle}
      </g>
      <rect x="484" y="28" width="32" height="20" rx="4" fill="#0b1719"/><rect x="484" y="952" width="32" height="20" rx="4" fill="#0b1719"/>`;
  };
  const names = Object.keys(bands); let last = '';
  const roll = () => { let outer, inner; do { outer = pick(names); inner = pick(names); } while (outer === inner || outer + inner === last); last = outer + inner; return { outer, inner, split: 205 + Math.random() * 45, n: pick([24, 28, 32, 36]), k: pick([5, 6, 8]) }; };
  const write = o => ['c', ...o.words.map(w => w.replace(/[|<>&"\p{Cc}]/gu, '').trim().slice(0, 24)), o.outer, o.inner, o.emblem, o.metal, o.n].join('|');
  const read = s => { const [c, one, two, outer, inner, emblem, metal, n] = String(s).split('|'); return c === 'c' && bands[outer] && bands[inner] && METALS[metal] && Object.hasOwn(EMBLEMS, emblem) && +n >= 24 && +n <= 36 ? { words: [one, two], outer, inner, emblem, metal, n: +n } : null; };
  // Countries and cities as they write themselves.
  const PLACES = ['POLSKA|WROCŁAW', 'POLSKA|ŁÓDŹ', 'POLSKA|GDAŃSK', 'POLSKA|KRAKÓW', 'УКРАЇНА|ЛЬВІВ', 'УКРАЇНА|ОДЕСА', 'УКРАЇНА|КИЇВ', 'LIETUVA|VILNIUS', 'LIETUVA|KAUNAS', 'LATVIJA|RĪGA', 'EESTI|TALLINN', 'ČESKO|PRAHA', 'ČESKO|BRNO', 'SLOVENSKO|KOŠICE', 'MAGYARORSZÁG|PÉCS', 'DEUTSCHLAND|BERLIN', 'DEUTSCHLAND|LEIPZIG', 'ÖSTERREICH|WIEN', 'ITALIA|ROMA', 'ITALIA|NAPOLI', 'FRANCE|LYON', 'FRANCE|PARIS', 'ESPAÑA|SEVILLA', 'PORTUGAL|PORTO', 'NEDERLAND|UTRECHT', 'DANMARK|AARHUS', 'NORGE|BERGEN', 'SVERIGE|MALMÖ', 'SUOMI|TURKU', 'ÍSLAND|REYKJAVÍK', 'HRVATSKA|SPLIT', 'SCOTLAND|GLASGOW', 'ENGLAND|LEEDS', 'IRELAND|CORK', 'USA|SEATTLE', 'USA|NEW ORLEANS', 'CANADA|MONTRÉAL', 'MÉXICO|OAXACA', 'BRASIL|RECIFE', 'ARGENTINA|ROSARIO', 'CHILE|VALPARAÍSO', 'TÜRKİYE|İZMİR', 'ΕΛΛΑΔΑ|ΑΘΗΝΑ', '日本|大阪市', '日本|函館市', '中国|上海', 'INDIA|MUMBAI', 'KENYA|MOMBASA', 'AUSTRALIA|PERTH', 'NEW ZEALAND|NAPIER'];
  const place = () => [...pick(PLACES).split('|'), String(1867 + Math.floor(Math.random() * 160))];
  const any = () => { const { outer, inner, n } = roll(); return { outer, inner, n, words: place(), emblem: pick(Object.keys(EMBLEMS)), metal: pick(Object.keys(METALS)) }; };
  return { draw, read, write, roll, any, place, pick, bands: names, metals: Object.keys(METALS) };
})();
(() => {
  const svg = document.getElementById('cover'), again = document.getElementById('recast'); if (!svg || !again) return;
  // The first cover carries the site's name; every new one is from an invented somewhere.
  let now = COVER.roll(); COVER.draw(svg, now); const own = document.getElementById('own');
  const cast = () => { now = COVER.any(); COVER.draw(svg, now); }; svg.addEventListener('click', cast); again.addEventListener('click', cast);
  own?.addEventListener('click', () => { if (now.emblem) try { sessionStorage.setItem('cast', COVER.write({ ...now, words: [now.words[0], now.words.slice(1).join(' ')] })); } catch {} });
})();
