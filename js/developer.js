import {SUPABASE_URL, SUPABASE_KEY} from './config.js';

export const developerEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);
const sanitize = value => Array.from(String(value ?? '').normalize('NFC')
 .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, 32).join('');
const developer = user => user?.app_metadata?.jejak_developer === true;

let session = null;
let refresh = null;
export const isDeveloper = () => Boolean(session && developer(session.user));
export const developerTitle = () => isDeveloper() ? sanitize(session.user.user_metadata?.jejak_title) || 'Developer' : '';

async function request(path, {method = 'POST', token, body} = {}) {
 const response = await fetch(SUPABASE_URL.replace(/\/+$/, '') + path, {
  method,
  headers: {apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(token ? {Authorization: 'Bearer ' + token} : {})},
  body: body === undefined ? undefined : JSON.stringify(body),
  signal: AbortSignal.timeout(10000)
 });
 if (!response.ok) throw new Error('Permintaan akun ditolak atau layanan sedang tidak tersedia.');
 return response.status === 204 ? null : response.json();
}

function setSession(data) {
 if (!developer(data?.user)) throw new Error('Akun ini belum diberi akses developer.');
 session = {...data, expires: Date.now() + data.expires_in * 1000};
}

async function token() {
 if (!session) throw new Error('Masuk lagi dengan akun developer.');
 if (Date.now() + 30000 < session.expires) return session.access_token;
 if (!refresh) {
  const current = session;
  refresh = request('/auth/v1/token?grant_type=refresh_token', {body: {refresh_token: current.refresh_token}})
   .then(data => { if (session === current) setSession(data); })
   .catch(error => { if (session === current) session = null; throw error; })
   .finally(() => { refresh = null; });
 }
 await refresh;
 if (!session) throw new Error('Sesi berakhir. Masuk lagi dengan akun developer.');
 return session.access_token;
}

export async function publishDeveloperTitle(roomId, peer) {
 if (!session) return;
 await request('/rest/v1/rpc/jp_set_developer_title', {
  token: await token(), body: {p_room: roomId, p_peer: peer}
 });
}

export async function readDeveloperTitles(roomId, peers) {
 if (!developerEnabled || !roomId || !peers.length) return new Map();
 const rows = await request('/rest/v1/rpc/jp_developer_titles', {body: {p_room: roomId, p_peers: peers}});
 return new Map(rows.map(row => [row.peer, sanitize(row.title)]));
}

async function signOut() {
 let bearer;
 try { bearer = await token(); } catch { /* sesi sudah berakhir */ }
 session = null;
 if (!bearer) return;
 try {
  await request('/rest/v1/rpc/jp_set_developer_title', {token: bearer, body: {p_room: null, p_peer: null}});
 } finally {
  await request('/auth/v1/logout?scope=local', {token: bearer});
 }
}

export function renderDeveloperAccount(container, nickname, onChange) {
 container.innerHTML = '<h2>Akun developer</h2><p class="account-status" role="status"></p>';
 const status = container.lastElementChild;
 const form = document.createElement('form');
 form.className = 'account-fields';
 container.append(form);

 if (!session) {
  form.innerHTML = '<label>Email<input class="in" name="email" type="email" autocomplete="username" required></label>'
   + '<label>Kata sandi<input class="in" name="password" type="password" autocomplete="current-password" required></label>'
   + '<button class="go" type="submit">Masuk</button>';
  form.onsubmit = async event => {
   event.preventDefault();
   const {email, password} = form.elements;
   const credentials = {email: email.value.trim(), password: password.value};
   password.value = '';
   const submit = form.querySelector('button');
   submit.disabled = true;
   status.textContent = 'Memeriksa akun…';
   try {
    let data;
    try { data = await request('/auth/v1/token?grant_type=password', {body: credentials}); }
    catch { throw new Error('Gagal masuk. Periksa email, kata sandi, dan koneksi.'); }
    setSession(data);
    onChange();
    if (form.isConnected) renderDeveloperAccount(container, nickname, onChange);
   } catch (error) {
    status.textContent = error.message;
    submit.disabled = false;
   } finally { credentials.password = ''; }
  };
 } else {
  form.innerHTML = '<div class="account-preview"><span class="developer-title"></span><b></b></div>'
   + '<label>Gelar di atas nama<input class="in" name="title" maxlength="32" autocomplete="off" required></label>'
   + '<div class="row"><button class="go" type="submit">Simpan gelar</button><button class="gh" type="button">Keluar akun</button></div>';
  const input = form.elements.title;
  const preview = form.querySelector('.developer-title');
  const [save, logout] = form.querySelectorAll('button');
  input.value = preview.textContent = developerTitle();
  form.querySelector('.account-preview b').textContent = nickname || 'Pendaki';
  input.oninput = () => { preview.textContent = sanitize(input.value) || 'Developer'; };
  form.onsubmit = async event => {
   event.preventDefault();
   const title = sanitize(input.value);
   if (!title) { status.textContent = 'Isi gelar yang ingin ditampilkan.'; return; }
   input.disabled = save.disabled = logout.disabled = true;
   try {
    const user = await request('/auth/v1/user', {method: 'PUT', token: await token(), body: {data: {jejak_title: title}}});
    if (!developer(user)) { session = null; throw new Error('Akses developer sudah tidak aktif.'); }
    session.user = user;
    input.value = preview.textContent = developerTitle();
    onChange();
    status.textContent = 'Gelar tersimpan.';
   } catch (error) {
    onChange();
    if (!session && form.isConnected) renderDeveloperAccount(container, nickname, onChange);
    status.textContent = error.message;
   } finally { input.disabled = save.disabled = logout.disabled = false; }
  };
  logout.onclick = async () => {
   save.disabled = logout.disabled = input.disabled = true;
   try { await signOut(); } catch { /* sesi lokal sudah diakhiri */ }
   onChange();
   if (form.isConnected) renderDeveloperAccount(container, nickname, onChange);
  };
 }
}
