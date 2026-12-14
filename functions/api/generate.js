import { json, toBase64, fromBase64, newId, extFor, imageUrl } from '../../server/util.js';
import { getUser, charge, refund } from '../../server/access.js';
import { buildEditPrompt, editHair } from '../../server/gemini.js';
import { findCut, findColor } from '../../shared/catalog.js';

// POST { photoId, cutId, colorId } -> one AI preview. Charges first, refunds on failure.
export async function onRequestPost({ request, env, data }) {
  const body = await request.json().catch(() => null);
  const cut = findCut(body?.cutId);
  const color = findColor(body?.colorId || 'natural');
  if (!body?.photoId || !cut || !color) return json({ error: 'Pick a photo, a cut and a color.' }, 400);

  const photo = await env.DB.prepare('SELECT * FROM photos WHERE id = ? AND user_id = ?').bind(body.photoId, data.uid).first();
  if (!photo) return json({ error: 'Photo not found. Upload it again.' }, 404);

  const user = await getUser(env, data.uid);
  const bill = await charge(env, user);
  if (!bill.ok) return json({ error: bill.error, code: bill.code }, bill.status);

  let result;
  try {
    const original = await env.BUCKET.get(photo.r2_key);
    if (!original) throw Object.assign(new Error('missing'), { userMessage: 'Original photo expired. Upload it again.', status: 410 });
    const buf = await original.arrayBuffer();
    const mime = original.httpMetadata?.contentType || 'image/jpeg';
    const analysis = JSON.parse(photo.analysis || '{}');
    result = await editHair(env, toBase64(buf), mime, buildEditPrompt(cut, color, analysis));
  } catch (e) {
    await refund(env, user.id, bill.mode);
    return json({ error: e.userMessage || 'Preview failed. You were not charged.' }, e.status || 502);
  }

  const id = newId();
  const key = `u/${user.id}/gen/${id}.${extFor(result.mimeType)}`;
  await env.BUCKET.put(key, fromBase64(result.b64), { httpMetadata: { contentType: result.mimeType } });
  await env.DB.prepare(
    'INSERT INTO generations (id, user_id, photo_id, cut_id, color_id, r2_key, charge_mode, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(id, user.id, photo.id, cut.id, color.id, key, bill.mode, Date.now())
    .run();

  return json({ id, imageUrl: imageUrl(key), cutId: cut.id, colorId: color.id });
}
