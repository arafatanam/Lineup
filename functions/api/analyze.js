import { json, toBase64, newId, extFor, imageUrl } from '../../server/util.js';
import { getUser, accessState } from '../../server/access.js';
import { analyzeFace } from '../../server/gemini.js';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 4 * 1024 * 1024;

// POST multipart { photo } -> stores the original, returns face analysis + 4 cut picks.
// Analysis is free (no credit used) but still sits behind the paywall when TEST_MODE is off.
export async function onRequestPost({ request, env, data }) {
  const user = await getUser(env, data.uid);
  const state = await accessState(env, user);
  if (!state.access) {
    return state.testMode
      ? json({ error: 'Test mode daily limit reached. Resets at 00:00 UTC.' }, 429)
      : json({ error: 'Unlock Lineup to start.', code: 'paywall' }, 402);
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get('photo');
  if (!file || typeof file === 'string') return json({ error: 'No photo received. Pick a photo and try again.' }, 400);
  if (file.size > MAX_BYTES) return json({ error: 'Photo is over 4 MB. Use a smaller photo.' }, 413);
  const type = file.type || 'image/jpeg';
  if (!ALLOWED.includes(type)) return json({ error: 'Use a JPG, PNG or WebP photo.' }, 415);

  const buf = await file.arrayBuffer();

  let analysis;
  try {
    analysis = await analyzeFace(env, toBase64(buf), type);
  } catch (e) {
    return json({ error: e.userMessage || 'Face analysis failed. Try again.' }, e.status || 502);
  }
  if (!analysis.faceDetected) {
    return json({ error: 'No clear face found. Use a front-facing selfie with your whole face and hairline in frame.' }, 422);
  }

  const id = newId();
  const key = `u/${user.id}/orig/${id}.${extFor(type)}`;
  await env.BUCKET.put(key, buf, { httpMetadata: { contentType: type } });
  await env.DB.prepare('INSERT INTO photos (id, user_id, r2_key, analysis, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(id, user.id, key, JSON.stringify(analysis), Date.now())
    .run();

  return json({ photoId: id, imageUrl: imageUrl(key), analysis });
}
