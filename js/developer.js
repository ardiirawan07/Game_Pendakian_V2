import {SUPABASE_URL, SUPABASE_KEY} from './config.js';

export const developerEnabled = Boolean(SUPABASE_URL && SUPABASE_KEY);
const STORAGE_KEY = 'jp.dev.session.v1';
const YEAR_MS = 365 * 24 * 60 * 60 * 1000;
const sanitize = value => Array.from(String(value ?? '').normalize('NFC')
 .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, 32).join('');
const developer = user => user?.app_metadata?.jejak_developer === true;

let session = null;
let refresh = null;
let keepAliveTimer = 0;

export const isDeveloper = () => Boolean(session && developer(session.user) && (!session.rememberUntil || Date.now() < session.rememberUntil));
export const developerTitle = () => isDeveloper() ? sanitize(session.user.user_metadata?.jejak_title) || 'Developer' : '';
export const developerExpiresAt = () => session?.rememberUntil || 0;

function saveStoredSession(data) {
 try {
  if (!data) {
   localStorage.removeItem(STORAGE_KEY);
   return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
   access_token: data.access_token,
   refresh_token: data.refresh_token,
   expires: data.expires,
   rememberUntil: data.rememberUntil,
   user: data.user
  }));
 } catch { /* abaikan bila penyimpanan browser terbatas */ }
}

function loadStoredSession() {
 try {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  const parsed = JSON.parse(raw);
  if (!parsed || !parsed.access_token || !developer(parsed.user)) return null;
  if (!parsed.rememberUntil || Date.now() >= parsed.rememberUntil) {
   localStorage.removeItem(STORAGE_KEY);
   return null;
  }
  return parsed;
 } catch {
  return null;
 }
}

function stopKeepAlive() {
 if (keepAliveTimer) {
  clearInterval(keepAliveTimer);
  keepAliveTimer = 0;
 }
}

function startKeepAlive() {
 stopKeepAlive();
 // perbarui access token secara berkala agar login tetap aktif sampai 1 tahun
 keepAliveTimer = setInterval(() => {
  if (!session) { stopKeepAlive(); return; }
  if (session.rememberUntil && Date.now() >= session.rememberUntil) {
   clearSession();
   return;
  }
  if (session.refresh_token && Date.now() + 10 * 60 * 1000 >= session.expires) {
   token().catch(() => {});
  }
 }, 15 * 60 * 1000);
}

function clearSession() {
 session = null;
 stopKeepAlive();
 saveStoredSession(null);
}

async function request(path, {method = 'POST', token, body} = {}) {
 const response = await fetch(SUPABASE_URL.replace(/\/+$/, '') + path, {
  method,
  headers: {apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(token ? {Authorization: 'Bearer ' + token} : {})},
  body: body === undefined ? undefined : JSON.stringify(body),
  signal: AbortSignal.timeout(10000)
 });
 if (!response.ok) {
  const err = new Error('Permintaan akun ditolak atau layanan sedang tidak tersedia.');
  err.status = response.status;
  throw err;
 }
 return response.status === 204 ? null : response.json();
}

function setSession(data, rememberUntil) {
 if (!developer(data?.user)) throw new Error('Akun ini belum diberi akses developer.');
 const expiresIn = Number(data.expires_in) || 3600;
 session = {
  ...data,
  expires: Date.now() + expiresIn * 1000,
  rememberUntil: rememberUntil || (Date.now() + YEAR_MS)
 };
 saveStoredSession(session);
 startKeepAlive();
}

async function token() {
 if (!session) throw new Error('Masuk lagi dengan akun developer.');
 if (session.rememberUntil && Date.now() >= session.rememberUntil) {
  clearSession();
  throw new Error('Sesi 1 tahun telah berakhir. Masuk lagi dengan akun developer.');
 }
 if (Date.now() + 30000 < session.expires) return session.access_token;
 if (!session.refresh_token) return session.access_token;
 if (!refresh) {
  const current = session;
  refresh = request('/auth/v1/token?grant_type=refresh_token', {body: {refresh_token: current.refresh_token}})
   .then(data => { if (session === current) setSession(data, current.rememberUntil); })
   .catch(error => {
    // hanya hapus sesi jika server secara tegas menolak refresh token (400/401); jika offline, pertahankan sesi lokal
    if (session === current && (error?.status === 400 || error?.status === 401)) clearSession();
    throw error;
   })
   .finally(() => { refresh = null; });
 }
 await refresh;
 if (!session) throw new Error('Sesi berakhir. Masuk lagi dengan akun developer.');
 return session.access_token;
}

export async function restoreDeveloperSession() {
 if (!developerEnabled) return false;
 if (session && isDeveloper()) return true;
 const stored = loadStoredSession();
 if (!stored) return false;
 session = stored;
 startKeepAlive();
 // perbarui access token di latar jika sudah dekat/lewat kedaluwarsa, tanpa memutus login jika sedang offline
 if (session.refresh_token && Date.now() + 60000 >= (session.expires || 0)) {
  try { await token(); } catch { /* tetap gunakan sesi tersimpan jika hanya kendala jaringan */ }
 }
 return isDeveloper();
}

// pulihkan sesi secara langsung saat modul dimuat agar status developer siap sejak awal
const _bootStored = developerEnabled ? loadStoredSession() : null;
if (_bootStored) {
 session = _bootStored;
 startKeepAlive();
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
 clearSession();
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
  const expText = session.rememberUntil
   ? new Date(session.rememberUntil).toLocaleDateString('id-ID', {day: 'numeric', month: 'long', year: 'numeric'})
   : '';
  form.innerHTML = '<div class="account-preview"><span class="developer-title"></span><b></b></div>'
   + (expText ? `<small class="nt">Login otomatis dipertahankan 1 tahun (hingga ${expText}).</small>` : '')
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
    if (!developer(user)) { clearSession(); throw new Error('Akses developer sudah tidak aktif.'); }
    session.user = user;
    saveStoredSession(session);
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
