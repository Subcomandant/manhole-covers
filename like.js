/* Likes outside the photograph's own page. The account code is fetched only when it is needed. */
const LIKES = (() => {
  const waits = {}, need = f => waits[f] ||= new Promise((ok, no) => { const t = document.createElement('script'); t.src = `/${f}.js`; t.onload = ok; t.onerror = () => { delete waits[f]; no(new Error(f)); }; document.head.append(t); });
  const inside = () => { try { return !!JSON.parse(localStorage.getItem('sb-qmmzvjcirntfhsxommxr-auth-token'))?.user; } catch { return false; } };
  const base = async () => { if (typeof supabase === 'undefined') await need('supabase'); if (typeof db === 'undefined') await need('member'); return db; };
  let mine; const load = () => inside() ? mine ||= base().then(d => d.from('likes').select('find_id').limit(5000)).then(r => { if (r.error) throw r.error; return new Set(r.data.map(x => x.find_id)); }).catch(x => { mine = null; throw x; }) : Promise.resolve(new Set());
  const set = async (o, on) => {
    const d = await base(), s = await load(); if (s.has(o.id) === on) return;
    const { error } = on ? await d.from('likes').insert({ find_id: o.id }) : await d.from('likes').delete().eq('find_id', o.id); if (error && error.code !== '23505') throw error;
    if (on) s.add(o.id); else s.delete(o.id); if (!error) o.likes = Math.max(0, o.likes + (on ? 1 : -1));
    document.querySelectorAll(`a[data-id="${o.id}"] .n`).forEach(n => { n.textContent = o.likes ? SITE.count(o.likes) : ''; });
  };
  // Signing in leads back to the photograph, which then takes the like.
  const enter = async o => { try { sessionStorage.setItem('like-after-sign-in', o.id); } catch {} const d = await base(), to = `${location.origin}/photo.html?id=${o.id}`; return d.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: to } }); };
  const HEART = 'M12 21C5 15.5 2 12.2 2 8.3 2 5.3 4.3 3 7.2 3c1.9 0 3.7 1 4.8 2.700C13.1 4 14.9 3 16.8 3 19.7 3 22 5.3 22 8.300c0 3.9-3 7.2-10 12.700z';
  const pop = el => { const h = document.createElement('div'); h.className = 'pop-heart'; h.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}" fill="currentColor"/></svg>`; el.append(h); setTimeout(() => h.remove(), 900); };
  // Two quick taps in one spot; dblclick itself is unreliable on phones.
  const twice = (el, fn) => { let t = 0, x = 0, y = 0; el.addEventListener('click', ev => { const now = performance.now(), near = Math.hypot(ev.clientX - x, ev.clientY - y) < 40; if (now - t < 350 && near) { t = 0; fn(ev); } else { t = now; x = ev.clientX; y = ev.clientY; } }); };
  return { inside, load, set, enter, HEART, pop, twice };
})();
