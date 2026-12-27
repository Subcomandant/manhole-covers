(() => {
  const $ = id => document.getElementById(id), svg = $('cover'), msg = $('castmsg'), f = $('casting');
  const EM = { rooster: 'Rooster', toad: 'Toad', lion: 'Lion', cat: 'Cat', rat: 'Rat', octopus: 'Octopus', eagle: 'Eagle', bear: 'Bear', mermaid: 'Mermaid', dragon: 'Dragon', snail: 'Snail', fish: 'Fish', key: 'Key', crown: 'Crown', anchor: 'Anchor', castle: 'Castle', ship: 'Ship', bridge: 'Bridge', lantern: 'Lantern', umbrella: 'Umbrella', wheel: 'Gears', leaf: 'Leaf', lily: 'Lily', sun: 'Sun' };
  const BANDS = { ribs: 'Ribs', studs: 'Studs', petals: 'Petals', zigzag: 'Zigzag', bricks: 'Bricks', waves: 'Waves' }, METALS = { iron: 'Iron', steel: 'Steel', patina: 'Green patina' };
  $('emblems').innerHTML = Object.entries(EM).map(([k, n]) => `<label title="${T(n)}"><input type="radio" name="emblem" value="${k}" aria-label="${T(n)}"><span><svg viewBox="0 0 512 512" aria-hidden="true"><path d="${EMBLEMS[k]}" fill="currentColor"/></svg></span></label>`).join('');
  for (const [n, l] of [['outer', BANDS], ['inner', BANDS], ['metal', METALS]]) f.elements[n].innerHTML = Object.entries(l).map(([k, t]) => `<option value="${k}">${T(t)}</option>`).join('');
  const v = n => f.elements[n].value; let n = 28;
  const now = () => ({ words: [v('one'), v('two')], outer: v('outer'), inner: v('inner'), emblem: v('emblem'), metal: v('metal'), n });
  const draw = () => { msg.textContent = ''; COVER.draw(svg, now()); };
  $('use').onclick = () => { try { sessionStorage.setItem('new-face', COVER.write(now())); } catch {} location.href = '/account.html?tab=profile'; };
  const put = r => { n = r.n; f.elements.outer.value = r.outer; f.elements.inner.value = r.inner; f.elements.metal.value = r.metal; f.querySelector(`[value=${r.emblem}]`).checked = true; };
  // The lettering is drawn by lot too, until the person writes their own.
  let typed = false; for (const x of ['one', 'two']) f.elements[x].addEventListener('input', () => { typed = true; });
  const words = ([a, b, y]) => { f.elements.one.value = a; f.elements.two.value = y ? `${b} ${y}` : b; };
  const roll = () => { const r = COVER.any(); put(r); if (!typed) words(r.words); draw(); };
  let due; f.addEventListener('input', () => { clearTimeout(due); due = setTimeout(draw, 60); }); f.addEventListener('submit', ev => ev.preventDefault());
  $('roll').onclick = roll;
  let sent = null; try { sent = COVER.read(sessionStorage.getItem('cast')); sessionStorage.removeItem('cast'); } catch {} if (sent) { put(sent); words(sent.words); draw(); } else roll(); document.fonts?.ready.then(draw);
  // A saved picture cannot reach the site's typeface, so the letters needed travel inside it.
  const b64 = async u => { const b = await (await fetch(u)).blob(); return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); }); };
  const picture = async () => {
    const text = svg.querySelector('text')?.textContent || '', files = [['/archivo-latin-standard-normal.woff2', '62% 125%', 'U+0-FF', /[\u0000-\u00ff]/], ['/archivo-latin-ext-standard-normal.woff2', '62% 125%', 'U+100-2BA,U+1E00-1E9F', /[\u0100-\u02ba\u1e00-\u1e9f]/], ['/archivo-cyrillic-companion.woff2', '25% 151%', 'U+301,U+400-45F,U+490-491', /[\u0400-\u04ff]/]].filter(x => x[3].test(text));
    const css = (await Promise.all(files.map(async x => `@font-face{font-family:Archivo;src:url(${await b64(x[0])}) format("woff2");font-weight:100 900;font-stretch:${x[1]};unicode-range:${x[2]}}`))).join('');
    const s = svg.cloneNode(true); s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', 1400); s.setAttribute('height', 1400); s.insertAdjacentHTML('afterbegin', `<style>${css}</style>`);
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(s)], { type: 'image/svg+xml' })), im = new Image(1400, 1400); im.src = url; await im.decode();
    const c = document.createElement('canvas'); c.width = c.height = 1400; const x = c.getContext('2d');
    // Safari sets the typeface only on the second drawing.
    x.drawImage(im, 0, 0, 1400, 1400); await new Promise(r => setTimeout(r, 250)); x.clearRect(0, 0, 1400, 1400); x.drawImage(im, 0, 0, 1400, 1400); URL.revokeObjectURL(url);
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png'));
  };
  $('save').onclick = async () => {
    const b = $('save'); b.disabled = true; msg.textContent = T('Making the picture…');
    try {
      const file = new File([await picture()], 'manhole-cover.png', { type: 'image/png' }); msg.textContent = '';
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    } catch { msg.textContent = T('The picture was not made. Try again.'); } finally { b.disabled = false; }
  };
})();
