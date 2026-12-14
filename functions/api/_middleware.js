import { readSession, sessionCookie } from '../../server/session.js';
import { json } from '../../server/util.js';

// Runs before every /api route. Gives each browser an anonymous user row.
export async function onRequest(ctx) {
  const { request, env } = ctx;
  const url = new URL(request.url);
  if (url.pathname === '/api/stripe-webhook') return ctx.next();

  try {
    if (!env.SESSION_SECRET) return json({ error: 'Server is missing SESSION_SECRET.' }, 500);
    if (!env.DB || !env.BUCKET) return json({ error: 'Server is missing the DB or BUCKET binding.' }, 500);

    let uid = await readSession(request, env.SESSION_SECRET);
    if (uid) {
      const row = await env.DB.prepare('SELECT id FROM users WHERE id = ?').bind(uid).first();
      if (!row) uid = null;
    }

    let setCookie = null;
    if (!uid) {
      uid = crypto.randomUUID();
      await env.DB.prepare('INSERT INTO users (id, credits, created_at) VALUES (?, 0, ?)').bind(uid, Date.now()).run();
      setCookie = await sessionCookie(uid, env.SESSION_SECRET);
    }

    ctx.data.uid = uid;
    const res = await ctx.next();
    if (!setCookie) return res;
    const out = new Response(res.body, res);
    out.headers.append('Set-Cookie', setCookie);
    return out;
  } catch (err) {
    console.error(err);
    return json({ error: 'Server error. Try again.' }, 500);
  }
}
