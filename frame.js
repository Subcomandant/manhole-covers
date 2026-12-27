/* Lines the cover up with a round or square guide, so every photograph in the collection sits in the middle. */
const FRAME = (() => {
  const FIT = .84; // the guide's width as a part of the frame
  // v: x, y = the point of the photograph in the middle; s = how much of it is seen; a = turn in radians.
  const draw = (c, img, v, n) => {
    c.width = c.height = n; const x = c.getContext('2d'), soft = document.createElement('canvas'); soft.width = soft.height = 8;
    // Where the photograph ends, a soft wash of its own colours goes on.
    soft.getContext('2d').drawImage(img, 0, 0, 8, 8); x.imageSmoothingQuality = 'high'; x.drawImage(soft, 1, 1, 6, 6, 0, 0, n, n);
    x.translate(n / 2, n / 2); x.rotate(v.a); x.scale(n / v.s, n / v.s); x.translate(-v.x, -v.y); x.drawImage(img, 0, 0);
  };
  const seek = img => {
    const k = 400 / Math.max(img.width, img.height), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data, g = new Float32Array(c.width * c.height); for (let i = 0; i < g.length; i++) g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2];
    const r = DESIGN.rim(g, c.width, c.height); return { x: r[0] / k, y: r[1] / k, s: 2 * r[2] / k / FIT, a: 0 };
  };
  const setup = box => {
    const stage = box.querySelector('canvas'), zoom = box.querySelector('[name=zoom]'), turn = box.querySelector('[name=turn]'), line = box.querySelector('.guide'), hands = new Map();
    let img, v, full, due;
    const paint = () => { due = 0; if (img) draw(stage, img, v, 720); };
    const show = () => { v.s = Math.min(full * 1.5, Math.max(full / 8, v.s)); v.x = Math.min(img.width, Math.max(0, v.x)); v.y = Math.min(img.height, Math.max(0, v.y)); zoom.value = Math.log2(full / v.s); due ||= requestAnimationFrame(paint); };
    const by = (dx, dy) => { const k = v.s / stage.clientWidth, c = Math.cos(v.a), s = Math.sin(v.a); v.x -= (dx * c + dy * s) * k; v.y -= (dy * c - dx * s) * k; };
    stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); hands.set(e.pointerId, [e.clientX, e.clientY]); });
    stage.addEventListener('pointermove', e => {
      const was = hands.get(e.pointerId); if (!was || !img) return; const now = [e.clientX, e.clientY];
      if (hands.size === 1) by(now[0] - was[0], now[1] - was[1]);
      else { const o = [...hands].find(([id]) => id !== e.pointerId)[1], far = p => Math.hypot(p[0] - o[0], p[1] - o[1]); by((now[0] - was[0]) / 2, (now[1] - was[1]) / 2); v.s *= Math.max(20, far(was)) / Math.max(20, far(now)); }
      hands.set(e.pointerId, now); show();
    });
    for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, e => hands.delete(e.pointerId));
    stage.addEventListener('wheel', e => { if (!img) return; e.preventDefault(); v.s *= Math.exp(Math.max(-60, Math.min(60, e.deltaY)) / 400); show(); }, { passive: false });
    stage.addEventListener('keydown', e => { const m = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]; if (!m || !img) return; e.preventDefault(); by(...m); show(); });
    zoom.oninput = () => { v.s = full / 2 ** zoom.value; show(); }; turn.oninput = () => { v.a = turn.value * Math.PI / 180; show(); };
    box.querySelectorAll('[name=frame]').forEach(r => r.addEventListener('change', () => { box.dataset.frame = r.value; line.setAttribute('d', r.value === 'square' ? 'M0 0h100v100H0zM8 8v84h84V8z' : 'M0 0h100v100H0zM50 8a42 42 0 1 0 0 84a42 42 0 1 0 0-84z'); }));
    const pick = value => { const r = box.querySelector(`[value=${value}]`); r.checked = true; r.dispatchEvent(new Event('change')); };
    return {
      load: (i, find, old) => { img = i; full = Math.min(i.width, i.height); v = { x: i.width / 2, y: i.height / 2, s: full, a: 0 }; pick(old ? (old.whole ? 'whole' : old.square ? 'square' : 'round') : find ? 'round' : 'whole'); if (old && !old.whole) v = { x: old.x, y: old.y, s: old.s, a: old.a }; else if (find || old) try { v = seek(i); } catch {} turn.value = v.a * 180 / Math.PI; show(); },
      get view() { return { ...v, whole: box.dataset.frame === 'whole', square: box.dataset.frame === 'square' }; },
      get whole() { return box.dataset.frame === 'whole'; },
      shot: n => { const c = document.createElement('canvas'); draw(c, img, v, Math.max(400, Math.min(n, Math.round(v.s)))); return c; },
    };
  };
  return { draw, seek, setup };
})();
