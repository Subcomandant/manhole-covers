/* Shared by the signed-in pages. */
const db = supabase.createClient(SITE.url, SITE.key, { auth: { flowType: 'pkce' } });
const $ = id => document.getElementById(id);
const signIn = () => {
  const to = new URL(location.href); to.hash = '';
  ['code', 'error', 'error_code', 'error_description'].forEach(k => to.searchParams.delete(k));
  return db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: to.href } });
};
async function member() {
  const { data: { session } } = await db.auth.getSession();
  $('gate').hidden = !!session; $('inside').hidden = !session;
  if (!session) { ME.set(null); $('signin').onclick = signIn; return null; }
  const { data, error } = await db.from('profiles').select('*').eq('id', session.user.id).single();
  if (error) { $('inside').hidden = true; $('gate').hidden = false; $('gate').querySelector('p').textContent = T('Your account did not load. Reload the page to try again.'); return null; }
  ME.set(data); return data;
}
async function thumbs(items) {
  const wait = items.filter(o => o.status !== 'approved'), out = new Map(items.map(o => [o.id, SITE.photo(o.thumb_path)]));
  if (wait.length) {
    const { data } = await db.storage.from('pending').createSignedUrls(wait.map(o => o.thumb_path), 3600);
    (data || []).forEach((d, i) => out.set(wait[i].id, d.signedUrl || ''));
  }
  return out;
}
