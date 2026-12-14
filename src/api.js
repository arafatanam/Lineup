async function request(path, options = {}) {
  const res = await fetch(path, { credentials: 'same-origin', ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status}). Try again.`);
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

const jsonBody = (body) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

export const api = {
  me: () => request('/api/me'),
  history: () => request('/api/history'),
  analyze: (blob) => {
    const form = new FormData();
    form.append('photo', blob, 'selfie.jpg');
    return request('/api/analyze', { method: 'POST', body: form });
  },
  generate: (body) => request('/api/generate', jsonBody(body)),
  checkout: (productId) => request('/api/checkout', jsonBody({ productId })),
  deleteAccount: () => request('/api/account', { method: 'DELETE' }),
};
