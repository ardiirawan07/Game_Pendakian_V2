// Multiplayer lewat Supabase Realtime, dipakai saat game dipasang di hosting statis seperti Vercel.
// Isi dari dashboard Supabase: Project URL dan publishable key (sb_publishable_...). Keduanya memang aman dilihat umum.
// JANGAN PERNAH mengisi kunci secret (sb_secret_...), service_role, atau kata sandi database di sini.
// Biarkan kosong untuk memakai server sendiri (node server.js).
export const SUPABASE_URL='https://cocflqsjaeyizxplemhm.supabase.co';
export const SUPABASE_KEY='sb_publishable_K1QT3Fore28i_UWZCk906w_DbWsVwci';
// Paket gratis Supabase membatasi 100 pesan per detik, jadi 20 orang per room adalah batas yang aman (paling banyak 40).
export const MAKS_PEMAIN=20;
// Server STUN membantu dua pemain saling menemukan alamatnya. Server TURN (opsional) menolong jaringan yang sangat tertutup.
export const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
