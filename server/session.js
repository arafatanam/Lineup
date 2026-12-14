// Anonymous sessions: a signed cookie holds the user id. No email or password in v1.
const enc = new TextEncoder();
const COOKIE = 'lu_sid';

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

export async function hmacHex(secret, message) {
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function readSession(request, secret) {
  const cookie = request.headers.get('cookie') || '';
  const match = cookie.match(/(?:^|;\s*)lu_sid=([^;]+)/);
  if (!match) return null;
  const [uid, sig] = decodeURIComponent(match[1]).split('.');
  if (!uid || !sig) return null;
  const expected = await hmacHex(secret, uid);
  return safeEqual(sig, expected) ? uid : null;
}

export async function sessionCookie(uid, secret) {
  const sig = await hmacHex(secret, uid);
  return `${COOKIE}=${uid}.${sig}; Path=/; Max-Age=63072000; HttpOnly; Secure; SameSite=Lax`;
}

export const clearCookie = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
