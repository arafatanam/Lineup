import { json, imageUrl } from '../../server/util.js';

export async function onRequestGet({ env, data }) {
  const { results } = await env.DB.prepare(
    `SELECT g.id, g.cut_id, g.color_id, g.r2_key, g.created_at, g.photo_id, p.r2_key AS photo_key, p.analysis
     FROM generations g JOIN photos p ON p.id = g.photo_id
     WHERE g.user_id = ? ORDER BY g.created_at DESC LIMIT 50`
  )
    .bind(data.uid)
    .all();

  return json({
    items: (results || []).map((r) => ({
      id: r.id,
      cutId: r.cut_id,
      colorId: r.color_id,
      imageUrl: imageUrl(r.r2_key),
      photoId: r.photo_id,
      photoUrl: imageUrl(r.photo_key),
      analysis: JSON.parse(r.analysis || 'null'),
      createdAt: r.created_at,
    })),
  });
}
