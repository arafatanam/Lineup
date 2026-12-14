import { json } from '../../server/util.js';
import { clearCookie } from '../../server/session.js';

// DELETE -> removes every photo, preview and row for this user.
export async function onRequestDelete({ env, data }) {
  const prefix = `u/${data.uid}/`;
  let cursor;
  do {
    const list = await env.BUCKET.list({ prefix, cursor });
    const keys = list.objects.map((o) => o.key);
    if (keys.length) await env.BUCKET.delete(keys);
    cursor = list.truncated ? list.cursor : undefined;
  } while (cursor);

  await env.DB.batch([
    env.DB.prepare('DELETE FROM generations WHERE user_id = ?').bind(data.uid),
    env.DB.prepare('DELETE FROM photos WHERE user_id = ?').bind(data.uid),
    env.DB.prepare('DELETE FROM users WHERE id = ?').bind(data.uid),
  ]);

  return json({ ok: true }, 200, { 'Set-Cookie': clearCookie });
}
