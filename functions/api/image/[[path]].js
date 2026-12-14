// GET /api/image/u/<uid>/... -> streams a private image from R2. Owners only.
export async function onRequestGet({ params, env, data }) {
  const key = Array.isArray(params.path) ? params.path.join('/') : String(params.path || '');
  if (!key.startsWith(`u/${data.uid}/`) || key.includes('..')) {
    return new Response('Not found', { status: 404 });
  }
  const obj = await env.BUCKET.get(key);
  if (!obj) return new Response('Not found', { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('etag', obj.httpEtag);
  headers.set('cache-control', 'private, max-age=86400');
  return new Response(obj.body, { headers });
}
