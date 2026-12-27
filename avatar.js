/* Underground characters, drawn from a recipe of five numbers: animal, hat, face, thing in hand, colour. */
const AVATAR = (() => {
  const INK = '#142527', o = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, c = (x, y, r, f, z = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${z}/>`, el = (x, y, a, b, f, z = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${z}/>`, NO = 'stroke="none"', ln = (d, w = 4, s = INK) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"/>`;
  const eyes = (x1, x2, y, r = 7) => c(x1, y, r, '#fff') + c(x2, y, r, '#fff') + c(x1 + 1, y + 1, r * .45, INK, NO) + c(x2 + 1, y + 1, r * .45, INK, NO);
  const body = f => o('M46 204c0-46 22-66 54-66s54 20 54 66z', f);
  // top: where a hat sits; e: eyes; m: moustache; w: half the hat's width.
  const ANIMALS = [
    { n: 'Mole', f: '#5b5866', top: 62, e: [83, 117, 92], m: 128, w: 40, d: el(100, 100, 45, 44, '#5b5866') + ln('M58 116l-16-3M58 122l-15 5M142 116l16-3M142 122l15 5', 3) + el(100, 114, 21, 15, '#d9a3a0') + el(100, 107, 10, 7, '#e8596a') + ln('M91 124q9 7 18 0', 3) },
    { n: 'Toad', f: '#7ba05b', top: 58, e: [70, 130, 72], m: 116, w: 34, d: c(70, 72, 19, '#7ba05b') + c(130, 72, 19, '#7ba05b') + el(100, 104, 56, 37, '#7ba05b') + o('M58 72h84v26H58z', '#7ba05b', NO) + ln('M54 108q46 30 92 0', 4) + c(92, 98, 2, INK, NO) + c(108, 98, 2, INK, NO) + c(60, 96, 4, '#56783b', NO) + c(141, 98, 5, '#56783b', NO) + c(132, 92, 3, '#56783b', NO) },
    { n: 'Rat', f: '#9a9ca3', top: 62, e: [84, 116, 92], m: 130, w: 34, d: c(58, 66, 21, '#9a9ca3') + c(58, 66, 12, '#e3a9a5', NO) + c(142, 66, 21, '#9a9ca3') + c(142, 66, 12, '#e3a9a5', NO) + o('M100 58c30 0 44 20 42 42-2 26-24 46-42 46s-40-20-42-46c-2-22 12-42 42-42z', '#9a9ca3') + ln('M70 122l-24-4M70 128l-22 8M130 122l24-4M130 128l22 8', 3) + el(100, 117, 9, 7, '#e8596a') + o('M94 132h12v13H94z', '#fff', 'stroke-width="3"') + ln('M100 132v13', 2) },
    { n: 'Rooster', f: '#f0e2c4', top: 64, e: [82, 118, 90], m: 122, w: 34, d: o('M74 66c-8-20 8-30 14-16 2-20 22-20 24 0 8-14 24-2 14 16z', '#d9402f') + el(100, 100, 42, 43, '#f0e2c4') + o('M91 128c-8 26 6 28 9 14 3 14 17 12 9-14z', '#d9402f') + o('M82 108l18-9 18 9-18 21z', '#f4b34d') + ln('M83 109h34', 3) },
    { n: 'Raccoon', f: '#8b9196', top: 64, e: [81, 119, 94], m: 130, w: 34, d: o('M60 78l-6-34 32 16zM140 78l6-34-32 16z', '#8b9196') + el(100, 101, 47, 42, '#8b9196') + o('M56 92q20-18 44-4 24-14 44 4-2 22-24 18-14-4-20-8-6 4-20 8-22 4-24-18z', '#2c3437', NO) + el(100, 121, 19, 14, '#e6e8e6', NO) + el(100, 114, 8, 6, INK, NO) + ln('M92 127q8 6 16 0', 3) },
    { n: 'Alligator', f: '#4f8a6b', top: 57, e: [80, 120, 72], m: 104, w: 30, d: c(80, 72, 16, '#4f8a6b') + c(120, 72, 16, '#4f8a6b') + o('M66 74h68c14 16 16 44 10 58-8 18-80 18-88 0-6-14-4-42 10-58z', '#4f8a6b') + ln('M58 122q42 16 84 0', 4) + o('M66 124l6 11 6-9zM84 127l6 11 6-10zM104 128l6 10 6-11zM122 126l6 9 6-11z', '#fff', 'stroke-width="2.5"') + c(90, 104, 3.5, INK, NO) + c(110, 104, 3.5, INK, NO) },
    { n: 'Hedgehog', f: '#7a5a45', top: 60, e: [84, 116, 98], m: 130, w: 40, d: o('M100 38l10 13 14-10 5 16 17-5 0 17 17 1-5 16 16 7-11 13 12 12-15 8 6 16-60 14-60-14 6-16-15-8 12-12-11-13 16-7-5-16 17-1 0-17 17 5 5-16 14 10z', '#7a5a45') + el(100, 106, 38, 36, '#ecd0a6') + el(100, 114, 9, 7, INK, NO) + ln('M90 126q10 8 20 0', 3) },
    { n: 'Cat', f: '#e08a3c', top: 64, e: [82, 118, 94], m: 126, w: 34, d: o('M60 82l-4-40 32 20zM140 82l4-40-32 20z', '#e08a3c') + el(100, 101, 46, 42, '#e08a3c') + ln('M100 62v13M88 64l3 11M112 64l-3 11', 4, '#a65617') + ln('M64 112l-22-4M64 119l-21 6M136 112l22-4M136 119l21 6', 3) + o('M93 110h14l-7 8z', '#e8596a', 'stroke-width="3"') + ln('M100 118q-5 9-12 5M100 118q5 9 12 5', 3) },
  ];
  // Hats are drawn with the brim on y = 0 and scaled to the head.
  const HATS = [
    ['Nothing', ''],
    ['Hard hat', o('M-38 2c0-30 18-42 38-42s38 12 38 42z', '#f4b34d') + o('M-9 -44h18v46h-18z', '#f7cd80') + o('M-48 0h96v9h-96z', '#f4b34d')],
    ['Head torch', o('M-41 -6q41-12 82 0v13q-41-12-82 0z', '#c8321f') + c(0, -5, 13, '#33464a') + c(0, -5, 7, '#fff3c4')],
    ['Top hat', o('M-26 0l-3-50h58l-3 50z', '#2c3437') + o('M-27 -16h54l1 13h-56z', '#c8321f') + el(0, 2, 44, 8, '#2c3437')],
    ['Manhole cover', `<g transform="rotate(-7)">${o('M-52 -8v7c0 9 104 9 104 0v-7z', '#33464a')}${el(0, -9, 52, 13, '#60797a')}${ln('M-30 -9h60M-20 -14h40M-20 -4h40', 3)}</g>`],
    ['Crown', o('M-32 2l-5-36 20 16 17-26 17 26 20-16-5 36z', '#f4b34d') + c(0, -10, 5, '#c8321f', NO)],
    ['Rain hat', o('M-32 0c-2-30 12-40 32-40s34 10 32 40z', '#f2cf3b') + o('M-50 6c10-14 90-14 100 0 4 8-12 6-50 4s-54 4-50-4z', '#f2cf3b')],
    ['Scholar’s cap', o('M-26 2v-20h52v20q-26 9-52 0z', '#2c3437') + o('M0 -40l54 18-54 18-54-18z', '#33464a') + ln('M0 -22l40 6v18', 3, '#f4b34d') + c(40, 5, 5, '#f4b34d', 'stroke-width="2"')],
  ];
  const FACES = [
    ['Nothing', () => ''],
    ['Glasses', a => c(a.e[0], a.e[2], 13, 'rgba(255,255,255,.25)', 'stroke-width="4"') + c(a.e[1], a.e[2], 13, 'rgba(255,255,255,.25)', 'stroke-width="4"') + ln(`M${a.e[0] + 13} ${a.e[2]}Q100 ${a.e[2] - 7} ${a.e[1] - 13} ${a.e[2]}`)],
    ['Moustache', a => `<g transform="translate(100 ${a.m})">${o('M0-4C-8-14-24-8-27 0c-4 7-11 7-15 3 4 13 26 13 42 1 16 12 38 12 42-1-4 4-11 4-15-3C24-8 8-14 0-4z', INK, NO)}</g>`],
    ['Monocle', a => c(a.e[1], a.e[2], 14, 'rgba(255,255,255,.3)', 'stroke="#f4b34d" stroke-width="5"') + ln(`M${a.e[1] + 12} ${a.e[2] + 8}q10 30 0 52`, 2.5, '#f4b34d')],
    ['Eye patch', a => ln(`M${a.e[0] - 26} ${a.e[2] - 16}L${a.e[1] + 22} ${a.e[2] + 10}`, 4) + el(a.e[0], a.e[2] + 1, 14, 13, INK, NO)],
    ['Bow tie', () => o('M100 157l-26-13v28zM100 157l26-13v28z', '#c8321f') + c(100, 157, 7, '#c8321f')],
  ];
  const HOLD = [
    ['Nothing', ''],
    ['Lantern', ln('M160 118v-8') + o('M146 124h28l5 38h-38z', '#ffe3a0') + o('M144 116h32v9h-32zM139 162h42v9h-42z', '#33464a') + c(160, 145, 7, '#f0862c', NO)],
    ['Wrench', `<g transform="rotate(14 160 150)">${o('M153 192v-62c-12-5-15-20-7-30l3 16h22l3-16c8 10 5 25-7 30v62z', '#a9b8b8')}</g>`],
    ['Plunger', o('M156 122h9v74h-9z', '#c98b4e') + o('M137 126c0-24 8-34 23-34s23 10 23 34z', '#c8321f')],
    ['Umbrella', ln('M160 92v92q0 10 10 10', 5) + o('M118 118c2-26 20-36 42-36s40 10 42 36q-10-9-21 0-10-9-21 0-10-9-21 0-11-9-21 0z', '#2f7f86')],
    ['Fish', `<g transform="rotate(-62 160 146)">${o('M126 146c14-20 44-20 56-2l18-13v28l-18-12c-12 18-42 18-56-1z', '#7fb7c4')}${c(140, 143, 3, INK, NO)}</g>`],
    ['Key', c(160, 112, 15, '#f4b34d') + c(160, 112, 5, '#fff') + o('M156 127h8v58h16v9h-24zM164 166h12v9h-12z', '#f4b34d')],
    ['Book', `<g transform="rotate(-8 158 150)">${o('M136 124h44v54h-44z', '#8a4fa0')}${o('M142 171h38v7h-38z', '#fff', 'stroke-width="3"')}${ln('M146 138h24M146 147h18', 4, '#fff')}</g>`],
  ];
  const COLOURS = [['Amber', '#f4b34d'], ['Teal', '#58a6a6'], ['Coral', '#ee7f66'], ['Lilac', '#b39bd3'], ['Moss', '#a8bf6a'], ['Sky', '#86b9e0'], ['Pink', '#f0a5bd'], ['Slate', '#7f9391']];
  const LISTS = [ANIMALS.map(a => a.n), ...[HATS, FACES, HOLD, COLOURS].map(l => l.map(x => x[0]))];
  const read = s => { const v = String(s || '').split('-').map(Number); return v.length === 5 && v.every((x, i) => Number.isInteger(x) && x >= 0 && x < LISTS[i].length) ? v : null; };
  const svg = s => {
    const v = read(s); if (!v) return ''; const a = ANIMALS[v[0]], k = a.w / 40, bg = COLOURS[v[4]][1], paw = v[3] ? el(152, 172, 15, 13, a.f) : '';
    // The colour behind is a cover seen from above: a rim and studs.
    const studs = Array.from({ length: 24 }, (_, i) => { const t = i / 24 * 2 * Math.PI; return c((100 + 88 * Math.cos(t)).toFixed(1), (100 + 88 * Math.sin(t)).toFixed(1), 3.4, 'rgba(20,37,39,.35)', NO); }).join('');
    return `<svg viewBox="0 0 200 200" aria-hidden="true" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${c(100, 100, 98, bg, NO)}${studs}<clipPath id="av"><circle cx="100" cy="100" r="98"/></clipPath><g clip-path="url(#av)">${body(a.f)}${v[2] === 5 ? FACES[5][1]() : ''}${a.d}${eyes(...a.e)}${v[2] && v[2] !== 5 ? FACES[v[2]][1](a) : ''}${v[1] ? `<g transform="translate(100 ${a.top}) scale(${k.toFixed(2)})">${HATS[v[1]][1]}</g>` : ''}${HOLD[v[3]][1]}${paw}</g>${c(100, 100, 97, 'none', 'stroke-width="5"')}</svg>`;
  };
  const roll = () => LISTS.map(l => Math.floor(Math.random() * l.length)).join('-');
  // A picture may also be a cover the person made; its drawing code is fetched only when one is met.
  const isCover = s => /^c(\|[^|<>&"]{0,24}){2}(\|[a-z]{1,10}){4}\|\d{2}$/.test(s || ''), waits = {};
  const need = f => waits[f] ||= new Promise((ok, no) => { const t = document.createElement('script'); t.src = `/${f}.js`; t.onload = ok; t.onerror = no; document.head.append(t); });
  const NEAR = '218 218 564 564';
  // Puts a picture into an element; false when there is none.
  const put = (el, s, near) => {
    if (read(s)) { el.innerHTML = svg(s); return true; }
    if (!isCover(s)) return false;
    el.innerHTML = `<svg viewBox="${near ? NEAR : '0 0 1000 1000'}" aria-hidden="true"><circle cx="500" cy="500" r="492" fill="#0b1719"/></svg>`; const at = el.firstChild;
    (async () => { if (typeof EMBLEMS === 'undefined') await need('emblems'); if (typeof COVER === 'undefined') await need('cover'); const o = COVER.read(s); if (o) COVER.draw(at, o); })().catch(() => {});
    return true;
  };
  // Small pictures in lists: each recipe becomes one image, however many times it is shown.
  const made = new Map(), NS = 'xmlns="http://www.w3.org/2000/svg"', link = t => URL.createObjectURL(new Blob([t], { type: 'image/svg+xml' }));
  // Close up, a cover shows only its middle: the lettering is too small to read there.
    const image = (s, near) => {
    const key = near ? `${s} near` : s;
    if (!made.has(key)) made.set(key, read(s) ? Promise.resolve(link(svg(s).replace('<svg ', `<svg ${NS} width="96" height="96" `))) : (async () => {
      if (!isCover(s)) return ''; if (typeof EMBLEMS === 'undefined') await need('emblems'); if (typeof COVER === 'undefined') await need('cover'); const o = COVER.read(s); if (!o) return '';
      const n = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); n.setAttribute('viewBox', near ? NEAR : '0 0 1000 1000'); n.setAttribute('width', 192); n.setAttribute('height', 192); COVER.draw(n, o); return link(new XMLSerializer().serializeToString(n));
    })().catch(() => ''));
    return made.get(key);
  };
  const fill = root => { for (const i of root.querySelectorAll('img[data-face]')) { const s = i.dataset.face; i.removeAttribute('data-face'); image(s, !('big' in i.dataset)).then(u => { if (u) i.src = u; else i.remove(); }); } };
  return { svg, read, roll, LISTS, isCover, put, fill };
})();
