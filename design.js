/* Finds the round cover in a photograph and describes its pattern, so the same casting can be recognised
   in another photograph however it is turned. Works on a grey image; nothing leaves the browser. */
const DESIGN = (() => {
  const R = 16, A = 96, B = 4, S = 160;
  const blur = (g, w, h) => {
    const o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, n = 0;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const u = x + i, v = y + j; if (u >= 0 && v >= 0 && u < w && v < h) { s += g[v * w + u]; n++; } }
      o[y * w + x] = s / n;
    }
    return o;
  };
  const circle = (g0, w, h) => {
    const g = blur(blur(g0, w, h), w, h), m = Math.min(w, h), E = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const p = y * w + x, a = g[p + 1] - g[p - 1], b = g[p + w] - g[p - w], q = Math.hypot(a, b);
      if (q > 5) E.push([x, y, a / q, b / q, Math.min(q, 30)]);
    }
    const lo = Math.round(m * .2), hi = Math.round(m * .5), C = new Float32Array(w * h);
    for (const [x, y, a, b, q] of E) for (const s of [-1, 1]) for (let r = lo; r <= hi; r++) {
      const u = Math.round(x + s * a * r), v = Math.round(y + s * b * r);
      if (u >= 0 && v >= 0 && u < w && v < h) C[v * w + u] += Math.sqrt(q) / Math.sqrt(r);
    }
    const c = blur(blur(blur(C, w, h), w, h), w, h), top = [];
    const order = [...c.keys()].sort((i, j) => c[j] - c[i]);
    for (const p of order) { const x = p % w, y = (p - x) / w; if (top.every(t => Math.hypot(t[0] - x, t[1] - y) > 4)) top.push([x, y]); if (top.length > 11) break; }
    let best = null;
    const score = (x, y, r) => {
      // How much of the rim lies on an edge that faces the centre.
      let s = 0; const N = 72, hit = [];
      for (let k = 0; k < N; k++) {
        const t = k / N * 2 * Math.PI, dx = Math.cos(t), dy = Math.sin(t); let v = 0;
        for (let d = -1; d < 2; d++) { const u = Math.round(x + dx * (r + d)), z = Math.round(y + dy * (r + d)); if (u > 0 && z > 0 && u < w - 1 && z < h - 1) { const p = z * w + u; v = Math.max(v, Math.abs((g[p + 1] - g[p - 1]) * dx + (g[p + w] - g[p - w]) * dy)); } }
        s += Math.min(v, 14);
      }
      return s / N * (1 + .55 * r / m);
    };
    for (const [x0, y0] of top) for (let r = lo; r <= hi; r++) { const s = score(x0, y0, r); if (!best || s > best[3]) best = [x0, y0, r, s]; }
    for (let it = 0; it < 3; it++) { const [x0, y0, r0] = best; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) for (let k = -2; k < 3; k++) { const s = score(x0 + i, y0 + j, r0 + k); if (s > best[3]) best = [x0 + i, y0 + j, r0 + k, s]; } }
    return best;
  };
  // A camera is rarely straight above, so the rim is an ellipse: centre, radius, stretch along and across.
  const tilt = (g0, w, h, c) => {
    const g = blur(blur(g0, w, h), w, h), N = 120;
    const score = ([x, y, r, p, q]) => {
      let s = 0;
      for (let k = 0; k < N; k++) {
        const t = k / N * 2 * Math.PI, co = Math.cos(t), si = Math.sin(t), X = x + r * (co * (1 + p) + si * q), Y = y + r * (si * (1 - p) + co * q), u = Math.round(X), z = Math.round(Y);
        if (u < 1 || z < 1 || u > w - 2 || z > h - 2) continue;
        const i = z * w + u; s += Math.min(16, Math.abs((g[i + 1] - g[i - 1]) * co + (g[i + w] - g[i - w]) * si));
      }
      return s / N;
    };
    let b = [c[0], c[1], c[2], 0, 0], v = score(b);
    for (const f of [.03, .015, .007]) for (let it = 0; it < 12; it++) {
      let moved = false;
      for (const st of [[1, 0, 0, 0, 0], [0, 1, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 1, 0], [0, 0, 0, 0, 1], [1, 0, 1, 0, 0], [0, 1, 1, 0, 0], [0, 0, 1, 1, 0], [0, 0, 1, -1, 0]]) for (const sg of [1, -1]) {
        const n = b.map((a, i) => a + st[i] * sg * f * (i < 3 ? c[2] : 1));
        if (Math.abs(n[3]) > .16 || Math.abs(n[4]) > .16 || Math.abs(n[2] / c[2] - 1) > .1) continue;
        const e = score(n); if (e > v * 1.002) { v = e; b = n; moved = true; }
      }
      if (!moved) break;
    }
    return b;
  };
  // The relief as edge directions on rings around the centre: 16 rings, 96 steps round, 4 directions.
  const gauss = (n, s) => { const k = []; for (let i = -n; i <= n; i++) k.push(Math.exp(-i * i / 2 / s / s)); const t = k.reduce((a, b) => a + b); return k.map(v => v / t); };
  const K1 = gauss(3, .8), K3 = gauss(9, 3), ref = (i, n) => { while (i < 0 || i >= n) i = i < 0 ? -i : 2 * n - 2 - i; return i; };
  const soft = (m, k) => {
    const n = (k.length - 1) / 2, t = new Float32Array(R * A), o = new Float32Array(R * A);
    for (let i = 0; i < R; i++) for (let a = 0; a < A; a++) { let v = 0; for (let j = -n; j <= n; j++) v += k[j + n] * m[ref(i + j, R) * A + a]; t[i * A + a] = v; }
    for (let i = 0; i < R; i++) for (let a = 0; a < A; a++) { let v = 0; for (let j = -n; j <= n; j++) v += k[j + n] * t[i * A + (a + j + A) % A]; o[i * A + a] = v; }
    return o;
  };
  const relief = (g, w, h, [cx, cy, r, sp, sq], [dx, dy, dr]) => {
    const f = 4, H = R * f, W = A * f, P = new Float32Array(H * W), x0 = cx + dx * r, y0 = cy + dy * r, r0 = r * dr, rad = i => .1 + .87 * (i + .5) / H;
    for (let i = 0; i < H; i++) for (let a = 0; a < W; a++) {
      const t = (a + .5) / W * 2 * Math.PI, co = Math.cos(t), si = Math.sin(t), q = r0 * rad(i), x = Math.min(w - 1.001, Math.max(0, x0 + q * (co * (1 + sp) + si * sq))), y = Math.min(h - 1.001, Math.max(0, y0 + q * (si * (1 - sp) + co * sq))), u = x | 0, v = y | 0, fx = x - u, fy = y - v, z = v * w + u;
      P[i * W + a] = (g[z] * (1 - fx) + g[z + 1] * fx) * (1 - fy) + (g[z + w] * (1 - fx) + g[z + w + 1] * fx) * fy;
    }
    const F = Array.from({ length: B }, () => new Float32Array(R * A));
    for (let i = 0; i < H; i++) for (let a = 0; a < W; a++) {
      const u = Math.max(0, i - 1), v = Math.min(H - 1, i + 1), gy = (P[v * W + a] - P[u * W + a]) / (v - u) * H / .87, gx = (P[i * W + (a + 1) % W] - P[i * W + (a + W - 1) % W]) / 2 * W / 2 / Math.PI / rad(i);
      const m = Math.hypot(gx, gy), d = ((Math.atan2(gy, gx) + 2 * Math.PI) % Math.PI) / Math.PI * B, k = Math.floor(d) % B, p = d - Math.floor(d), c = (i / f | 0) * A + (a / f | 0);
      F[k][c] += m * (1 - p) / 16; F[(k + 1) % B][c] += m * p / 16;
    }
    const S1 = F.map(m => soft(m, K1)), e = soft(S1[0].map((_, i) => S1.reduce((s, m) => s + m[i] * m[i], 0)), K3).map(Math.sqrt), mean = e.reduce((a, b) => a + b) / e.length;
    return S1.map(m => { const o = new Float32Array(R * A); for (let i = 0; i < R; i++) { let s = 0; for (let a = 0; a < A; a++) s += o[i * A + a] = Math.sqrt(m[i * A + a] / (e[i * A + a] + .15 * mean)); s /= A; const k = Math.sqrt(.1 + .87 * (i + .5) / R); for (let a = 0; a < A; a++) o[i * A + a] = (o[i * A + a] - s) * k; } return o; });
  };
  // Turning the cover only shifts the steps, so patterns are compared by frequency. Weights favour detail over plain grids.
  const LO = 3, HI = A / 2, NF = HI - LO + 1, WT = [0.42, 0.38, 0.45, 0.46, 0.48, 0.46, 0.5, 0.46, 0.51, 0.49, 0.54, 0.54, 0.53, 0.57, 0.59, 0.63, 0.64, 0.67, 0.7, 0.7, 0.69, 0.68, 0.74, 0.81, 0.83, 0.92, 0.93, 1.01, 1.03, 1.11, 1.12, 1.17, 1.22, 1.27, 1.38, 1.49, 1.56, 1.7, 1.79, 1.81, 1.9, 2.07, 2.05, 1.92, 2.06, 2.03];
  const COS = new Float32Array(A), SIN = new Float32Array(A); for (let i = 0; i < A; i++) { COS[i] = Math.cos(i / A * 2 * Math.PI); SIN[i] = Math.sin(i / A * 2 * Math.PI); }
  const wave = F => {
    const o = new Float32Array(B * R * NF * 2); let n = 0, p = 0;
    for (const m of F) for (let i = 0; i < R; i++) for (let k = 0; k < NF; k++) {
      let c = 0, s = 0; for (let a = 0; a < A; a++) { const z = a * (k + LO) % A, v = m[i * A + a]; c += v * COS[z]; s -= v * SIN[z]; }
      c *= WT[k]; s *= WT[k]; o[p++] = c; o[p++] = s; n += (c * c + s * s) * (k + LO === HI ? .5 : 1);
    }
    n = Math.sqrt(n) || 1; return o.map(v => v / n);
  };
  const JIT = []; for (const a of [-.05, 0, .05]) for (const b of [-.05, 0, .05]) for (const c of [.94, 1, 1.06]) JIT.push([a, b, c]);
  const like = (Q, w) => {
    let best = 0;
    for (const q of Q) {
      const c = new Float32Array(NF), s = new Float32Array(NF);
      for (let p = 0; p < q.length;) for (let k = 0; k < NF; k++, p += 2) { c[k] += q[p] * w[p] + q[p + 1] * w[p + 1]; s[k] += q[p + 1] * w[p] - q[p] * w[p + 1]; }
      s[NF - 1] *= .5; c[NF - 1] *= .5;
      for (let a = 0; a < A; a++) { let v = 0; for (let k = 0; k < NF; k++) { const z = a * (k + LO) % A; v += c[k] * COS[z] - s[k] * SIN[z]; } if (v > best) best = v; }
    }
    return best;
  };
  const grey = (g, w, h) => {
    const k = S / Math.min(w, h), W = Math.round(w * k), H = Math.round(h * k), o = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let v = Math.floor(y / k); v < (y + 1) / k && v < h; v++) for (let u = Math.floor(x / k); u < (x + 1) / k && u < w; u++) { s += g[v * w + u]; n++; } o[y * W + x] = s / n; }
    const c = circle(o, W, H); return tilt(g, w, h, [c[0] / k, c[1] / k, c[2] / k]);
  };
  // read: photograph (longest side 400) to the kept description, plus the variants used to search with.
  const read = (g, w, h) => {
    const c = grey(g, w, h), s = blur(g, w, h), F = relief(s, w, h, c, [0, 0, 1]);
    let top = 0; for (const m of F) for (const v of m) top = Math.max(top, Math.abs(v));
    let t = ''; for (const m of F) for (const v of m) t += String.fromCharCode(Math.round(v / top * 127) + 128);
    return { sig: btoa(t), search: JIT.map(j => wave(relief(s, w, h, c, j))), rim: c };
  };
  const open = sig => { const t = atob(sig), F = []; for (let b = 0; b < B; b++) { const m = new Float32Array(R * A); for (let i = 0; i < m.length; i++) m[i] = t.charCodeAt(b * R * A + i) - 128; F.push(m); } return wave(F); };
  const photo = async url => {
    const r = await fetch(url); if (!r.ok) throw new Error('photo');
    const img = await createImageBitmap(await r.blob()), k = 400 / Math.max(img.width, img.height), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data, g = new Float32Array(c.width * c.height);
    for (let i = 0; i < g.length; i++) g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2];
    return read(g, c.width, c.height);
  };
  // Set on 49 real covers: nothing false scored above SAME; look-alikes sit above NEAR. Some true pairs are missed.
  return { read, rim: grey, open, like, photo, SAME: .35, NEAR: .29 };
})();
if (typeof module !== 'undefined') module.exports = DESIGN;
