/* Shared by the signed-in pages. */
const db = supabase.createClient(SITE.url, SITE.key, { auth: { flowType: 'pkce' } });
const $ = id => document.getElementById(id);
const signIn = () => db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
async function member() {
  const { data: { session } } = await db.auth.getSession();
  $('gate').hidden = !!session; $('inside').hidden = !session;
  if (!session) { $('signin').onclick = signIn; return null; }
  const { data, error } = await db.from('profiles').select('*').eq('id', session.user.id).single();
  if (error) { $('inside').hidden = true; $('gate').hidden = false; $('gate').querySelector('p').textContent = 'Your account did not load. Reload the page to try again.'; return null; }
  return data;
}
async function thumbs(items) {
  const wait = items.filter(o => o.status !== 'approved'), out = new Map(items.map(o => [o.id, SITE.photo(o.thumb_path)]));
  if (wait.length) {
    const { data } = await db.storage.from('pending').createSignedUrls(wait.map(o => o.thumb_path), 3600);
    (data || []).forEach((d, i) => out.set(wait[i].id, d.signedUrl || ''));
  }
  return out;
}
