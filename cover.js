/* Draws an invented cast-iron cover. Opacity is height; the SVG lighting filter turns it into relief. */
(() => {
  const svg = document.getElementById('cover');
  if (!svg) return;
  const pt = (r, a) => `${(500 + r * Math.cos(a)).toFixed(1)},${(500 + r * Math.sin(a)).toFixed(1)}`;
  const T = Math.PI * 2;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const ring = (r, w, o = 1) => `<circle cx="500" cy="500" r="${r}" fill="none" stroke="#fff" stroke-width="${w}" opacity="${o}"/>`;
  const around = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n * T, i)).join('');
  const bands = {
    ribs: (a, b, n) => around(n, t => `<path d="M${pt(a, t)}L${pt(b, t)}" stroke="#fff" stroke-width="${Math.min(13, a * T / n * .45)}"/>`),
    studs: (a, b, n) => { const rows = Math.max(1, Math.round((b - a) / 34)); let s = ''; for (let k = 0; k < rows; k++) { const r = a + (k + .5) * (b - a) / rows; const m = Math.round(r * T / 38); s += around(m, t => { const [x, y] = pt(r, t + (k % 2) * T / m / 2).split(','); return `<circle cx="${x}" cy="${y}" r="9.5"/>`; }); } return s; },
    petals: (a, b, n) => { const m = Math.max(6, Math.round(n / 4)), h = T / m / 2; return around(m, t => `<path d="M${pt(a, t)}Q${pt((a + b) / 2, t + h * 1.25)} ${pt(b, t)}Q${pt((a + b) / 2, t - h * 1.25)} ${pt(a, t)}Z" fill="none" stroke="#fff" stroke-width="9"/><path d="M${pt(a + 20, t)}L${pt(b - 24, t)}" stroke="#fff" stroke-width="8"/>`); },
    zigzag: (a, b, n) => { const m = Math.round(n / 2) * 2; const line = (p, q) => `<path d="M${Array.from({ length: m }, (_, i) => pt(i % 2 ? p : q, i / m * T)).join('L')}Z" fill="none" stroke="#fff" stroke-width="10" stroke-linejoin="round"/>`; const mid = (a + b) / 2; return line(a, mid) + line(mid, b); },
    bricks: (a, b, n) => { const rows = Math.max(2, Math.round((b - a) / 32)), h = (b - a) / rows; let s = ''; for (let k = 0; k < rows; k++) { const r = a + (k + .5) * h, m = Math.round(r * T / 74); s += around(m, t => { const o = (k % 2) * T / m / 2, w = T / m * .8; return `<path d="M${pt(r, t + o)}A${r} ${r} 0 0 1 ${pt(r, t + o + w)}" fill="none" stroke="#fff" stroke-width="${h * .62}"/>`; }); } return s; }
  };
  let last = '';
  function cast() {
    const names = Object.keys(bands);
    let outer, inner; do { outer = pick(names); inner = pick(names); } while (outer === inner || outer + inner === last);
    last = outer + inner;
    const split = 205 + Math.random() * 45, n = pick([24, 28, 32, 36]);
    const k = pick([5, 6, 8]);
    const star = `<path d="M${Array.from({ length: k * 2 }, (_, i) => pt(i % 2 ? 34 : 76, i / (k * 2) * T - T / 4)).join('L')}Z"/>`;
    svg.innerHTML = `<defs>
      <path id="arc" d="M500,500m-398,0a398,398 0 1,1 796,0a398,398 0 1,1 -796,0"/>
      <filter id="iron" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="7" result="n"/>
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .22 0 0 0 0" result="g"/>
        <feGaussianBlur in="SourceAlpha" stdDeviation="2.2" result="b"/>
        <feComposite in="b" in2="g" operator="arithmetic" k2=".9" k3=".16" result="h"/>
        <feDiffuseLighting in="h" surfaceScale="13" diffuseConstant=".95" lighting-color="#ffbf73" result="warm"><fePointLight x="60" y="-60" z="330"/></feDiffuseLighting>
        <feDiffuseLighting in="h" surfaceScale="11" diffuseConstant=".5" lighting-color="#4fa3a6" result="cool"><feDistantLight azimuth="35" elevation="28"/></feDiffuseLighting>
        <feSpecularLighting in="h" surfaceScale="9" specularConstant=".75" specularExponent="22" lighting-color="#ffd9a0" result="wet"><fePointLight x="120" y="0" z="260"/></feSpecularLighting>
        <feComposite in="warm" in2="cool" operator="arithmetic" k2=".62" k3=".5" result="l"/>
        <feComposite in="l" in2="wet" operator="arithmetic" k2="1" k3=".7" result="m"/>
        <feComposite in="m" in2="SourceAlpha" operator="in"/>
      </filter></defs>
      <circle cx="500" cy="500" r="492" fill="#0b1719"/>
      <g filter="url(#iron)" fill="#fff"><circle cx="500" cy="500" r="476" opacity=".5"/>
      ${ring(463, 22)}${ring(368, 9)}${ring(split, 10)}${ring(100, 9)}
      <text font-family="Archivo,Arial,sans-serif" font-weight="850" font-size="59" style="font-stretch:112%" dominant-baseline="central"><textPath href="#arc" textLength="2478" lengthAdjust="spacing">MANHOLE COVERS AROUND THE WORLD ✦ </textPath></text>
      ${bands[outer](split + 20, 350, n * 2)}${bands[inner](118, split - 18, n)}${star}
      </g>
      <rect x="484" y="28" width="32" height="20" rx="4" fill="#0b1719"/><rect x="484" y="952" width="32" height="20" rx="4" fill="#0b1719"/>`;
  }
  cast();
  svg.addEventListener('click', cast);
  document.getElementById('recast')?.addEventListener('click', cast);
})();
