/* The picture in the top corner: shows who is signed in and opens the account. */
const ME = (() => {
  const a = document.getElementById('me'), KEY = 'me', kept = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };
  const NOBODY = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 21c.6-4.6 3.9-7 8.5-7s7.9 2.4 8.5 7" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const show = p => {
    if (!a) return; a.classList.toggle('in', !!p); const t = p ? T('My account') + (p.name ? `: ${p.name}` : '') : T('Sign in'); a.setAttribute('aria-label', t); a.title = t;
    if (p && AVATAR.put(a, p.avatar, true)) return;
    const l = p && [...(p.name || '')][0]; if (l) { a.innerHTML = '<b></b>'; a.firstChild.textContent = l.toLocaleUpperCase(); } else a.innerHTML = NOBODY;
  };
  const set = p => { const o = p ? { id: p.id, name: p.display_name, avatar: p.avatar } : null; try { if (o) localStorage.setItem(KEY, JSON.stringify(o)); else localStorage.removeItem(KEY); } catch {} show(o); };
  // Pages without the account code read the stored session only to know that there is one.
  let s = null; try { s = JSON.parse(localStorage.getItem('sb-qmmzvjcirntfhsxommxr-auth-token')); } catch {}
  const old = kept(), id = s?.user?.id;
  if (!id) set(null);
  else {
    show(old?.id === id ? old : { name: '', avatar: '' });
    if (old?.id !== id && typeof SITE !== 'undefined' && s.expires_at * 1000 > Date.now()) fetch(`${SITE.url}/rest/v1/profiles?select=id,display_name,avatar&id=eq.${id}`, { headers: { apikey: SITE.key, authorization: `Bearer ${s.access_token}` } }).then(r => r.ok ? r.json() : []).then(l => { if (l[0]) set(l[0]); }).catch(() => {});
  }
  return { set };
})();
