import { hmacHex, safeEqual } from './session.js';

// Verifies the Stripe-Signature header without the Stripe SDK (Workers-friendly).
export async function verifyStripeSignature(payload, header, secret, toleranceSec = 300) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(
    header.split(',').map((kv) => {
      const i = kv.indexOf('=');
      return [kv.slice(0, i).trim(), kv.slice(i + 1).trim()];
    })
  );
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = await hmacHex(secret, `${t}.${payload}`);
  const signatures = header
    .split(',')
    .filter((kv) => kv.trim().startsWith('v1='))
    .map((kv) => kv.trim().slice(3));
  return signatures.some((s) => safeEqual(s, expected));
}

export async function createCheckoutSession(env, { product, priceId, uid, origin }) {
  const params = new URLSearchParams({
    mode: product.kind === 'sub' ? 'subscription' : 'payment',
    'line_items[0][price]': priceId,
    'line_items[0][quantity]': '1',
    success_url: `${origin}/?checkout=success`,
    cancel_url: `${origin}/?checkout=cancel`,
    client_reference_id: uid,
    'metadata[user_id]': uid,
    'metadata[product_id]': product.id,
    allow_promotion_codes: 'true',
  });
  if (product.kind === 'sub') {
    params.set('subscription_data[metadata][user_id]', uid);
    params.set('subscription_data[metadata][product_id]', product.id);
  }

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: params,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Stripe checkout failed.');
  return data.url;
}
