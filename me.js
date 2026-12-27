/* The picture in the top corner: shows who is signed in and opens the account. */
const ME = (() => {
  const a = document.getElementById('me'), KEY = 'me', kept = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const NOBODY = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 21c.6-4.6 3.9-7 8.5-7s7.9 2.4 8.5 7" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const show = p => {
    if (!a) return; a.classList.toggle('in', !!p); const t = p ? T('My account') + (p.name ? `: ${p.name}` : '') : T('Sign in'); a.setAttribute('aria-label', t); a.title = t;
    if (p && AVATAR.put(a, p.avatar, true)) return;
    const l = p && [...(p.name || '')][0]; if (l) { a.innerHTML = '<b></b>'; a.firstChild.textContent = l.toLocaleUpperCase(); } else a.innerHTML = NOBODY;
  };
  const set = p => { const n = a?.querySelector('em')?.textContent; const o = p ? { id: p.id, name: p.display_name, avatar: p.avatar } : null; try { if (o) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); } catch {} show(o); if (o && n) badge(n); };
  // Pages without the account code read the stored session only to know that there is one.
  let s = null; try { s = JSON.parse(localStorage.getItem('sb-qmmzvjcirntfhsxommxr-auth-token')); } catch {}
  const old = kept(), id = s?.user?.id;
  if (!id) set(null);
  else {
    show(old?.id === id ? old : { name: '', avatar: '' });
    if (old?.id !== id && typeof SITE !== 'undefined' && s.expires_at * 1000 > Date.now()) fetch(`${SITE.url}/rest/v1/profiles?select=id,display_name,avatar&id=eq.${id}`, { headers: { apikey: SITE.key, authorization: `Bearer ${s.access_token}` } }).then(r => r.ok ? r.json() : []).then(l => { if (l[0]) set(l[0]); }).catch(() => {});
  }
  // How many photographs the followed authors have published since the last look. Asked at most once in five minutes.
  const badge = n => { if (!a) return; a.querySelector('em')?.remove(); if (n) { const m = document.createElement('em'); m.textContent = n > 99 ? '99+' : n; a.append(m); a.title = `${T('My account')}. ${T('New photographs: {n}', { n })}`; a.setAttribute('aria-label', a.title); a.href = '/account.html?tab=following'; } else a.href = '/account.html'; };
  const count = async () => {
    if (!id || typeof SITE === 'undefined' || s.expires_at * 1000 < Date.now()) return; let c; try { c = JSON.parse(sessionStorage.getItem('fresh')); } catch {}
    if (!c || c.id !== id || Date.now() - c.at > 3e5) {
      const get = async (q, t) => { const r = await fetch(`${SITE.url}/rest/v1/${q}`, { headers: { apikey: SITE.key, ...(t && { authorization: `Bearer ${s.access_token}` }) } }); if (!r.ok) throw new Error(r.status); return r.json(); };
      const f = await get('follows?select=author_id,seen_at', true); let n = 0;
      if (f.length) { const from = f.map(x => x.seen_at).sort()[0], l = await get(`finds?${new URLSearchParams({ select: 'author_id,published_at', status: 'eq.approved', author_id: `in.(${f.map(x => x.author_id).join(',')})`, published_at: `gt.${from}`, limit: '500' })}`); n = l.filter(o => f.some(x => x.author_id === o.author_id && new Date(o.published_at) > new Date(x.seen_at))).length; }
      c = { id, n, at: Date.now() }; try { sessionStorage.setItem('fresh', JSON.stringify(c)); } catch {}
    }
    badge(c.n);
  };
  count().catch(() => {});
  const fresh = () => { try { sessionStorage.removeItem('fresh'); } catch {} badge(0); };
  return { set, fresh };
})();
