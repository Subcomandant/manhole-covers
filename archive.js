/* The owner's own copy: every photograph and every row in one zip file, made in the browser. */
const ARCHIVE = (() => {
  const enc = new TextEncoder(), TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
  // Photographs are compressed already, so the files are stored as they are.
  const zip = () => {
    const parts = [], dir = []; let at = 0, n = 0, size = 0; const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, day = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
    const head = (sig, name, c, len, off) => { const mid = sig === 0x02014b50, v = new DataView(new ArrayBuffer(mid ? 46 : 30)); let p = 0; const w = (x, s) => { if (s === 4) v.setUint32(p, x, true); else v.setUint16(p, x, true); p += s; }; w(sig, 4); if (mid) w(20, 2); w(20, 2); w(0x800, 2); w(0, 2); w(time, 2); w(day, 2); w(c, 4); w(len, 4); w(len, 4); w(name.length, 2); w(0, 2); if (mid) { w(0, 2); w(0, 2); w(0, 2); w(0, 4); w(off, 4); } return new Uint8Array(v.buffer); };
    return {
      add(path, bytes) { const name = enc.encode(path), c = crc(bytes); if (at + bytes.length > 3.9e9) throw new Error('size'); parts.push(head(0x04034b50, name, c, bytes.length), name, new Blob([bytes])); const h = head(0x02014b50, name, c, bytes.length, at); dir.push(h, name); size += h.length + name.length; at += 30 + name.length + bytes.length; n++; },
      done() { const v = new DataView(new ArrayBuffer(22)); v.setUint32(0, 0x06054b50, true); v.setUint16(8, n, true); v.setUint16(10, n, true); v.setUint32(12, size, true); v.setUint32(16, at, true); return new Blob([...parts, ...dir, new Uint8Array(v.buffer)], { type: 'application/zip' }); }
    };
  };
  const clean = s => String(s).normalize('NFC').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|[. ]+$/g, '').slice(0, 60) || 'x';
  const all = async table => { const out = []; for (let i = 0; ; i += 500) { const { data, error } = await db.from(table).select('*').order(table === 'finds' ? 'id' : 'a').order(table === 'finds' ? 'created_at' : 'b').range(i, i + 499); if (error) throw error; out.push(...data); if (data.length < 500) return out; } };
  const make = async step => {
    const [finds, matches] = await Promise.all([all('finds'), all('matches')]), z = zip(), lost = [], e = SITE.esc; let i = 0;
    const rows = finds.map(o => ({ ...o, file: `photos/${clean(o.country)}/${clean(o.city)}/${clean(o.title)} ${o.id.slice(0, 8)}.jpg` })), queue = [...rows];
    const take = async o => { for (let k = 0; k < 3; k++) { const { data, error } = await db.storage.from(o.status === 'approved' ? 'photos' : 'pending').download(o.photo_path); if (!error) return new Uint8Array(await data.arrayBuffer()); await new Promise(r => setTimeout(r, 800 * (k + 1))); } return null; };
    await Promise.all([1, 2, 3, 4].map(async () => { for (let o; (o = queue.shift());) { const b = await take(o); if (b) z.add(o.file, b); else { lost.push(o.id); o.file = ''; } step(++i, rows.length); } }));
    const cols = ['id', 'status', 'kind', 'title', 'description', 'word', 'purpose', 'artist', 'theme', 'city', 'country', 'lat', 'lng', 'author_name', 'likes', 'created_at', 'file'], cell = v => { v = String(v ?? ''); if (typeof v === 'string' && /^[=+@\t]/.test(v)) v = `'${v}`; return `"${v.replace(/"/g, '""')}"`; };
    z.add('data.json', enc.encode(JSON.stringify({ made: new Date().toISOString(), finds: rows, matches }, null, 1)));
    z.add('list.csv', enc.encode(`\ufeff${[cols, ...rows.map(o => cols.map(c => o[c]))].map(r => r.map(cell).join(',')).join('\r\n')}`));
    z.add('index.html', enc.encode(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Manhole Covers Around the World</title><style>body{font:16px/1.5 sans-serif;margin:24px;background:#101819;color:#e4ece9}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:24px}img{width:100%;aspect-ratio:1;object-fit:cover}a{color:#ffc765}</style><h1>Manhole Covers Around the World</h1><p>${new Date().toLocaleDateString()}. ${rows.length}</p><main>${rows.filter(o => o.file).map(o => { const f = o.file.split('/').map(encodeURIComponent).join('/'); return `<div><a href="${f}"><img loading="lazy" src="${f}" alt=""></a><b>${e(o.title)}</b><br>${e(o.city)}, ${e(o.country)}<br><a href="https://www.openstreetmap.org/?mlat=${+o.lat}&mlon=${+o.lng}#map=17/${+o.lat}/${+o.lng}">${(+o.lat).toFixed(5)}, ${(+o.lng).toFixed(5)}</a><p>${e(o.description)}</p></div>`; }).join('')}</main>`));
    return { file: z.done(), lost: lost.length, count: rows.length };
  };
  const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 120000); };
  return { make, save };
})();
