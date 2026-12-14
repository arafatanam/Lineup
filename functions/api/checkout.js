import { json } from '../../server/util.js';
import { findProduct } from '../../server/products.js';
import { createCheckoutSession } from '../../server/stripe.js';

export async function onRequestPost({ request, env, data }) {
  const { productId } = (await request.json().catch(() => ({}))) || {};
  const product = findProduct(productId);
  if (!product) return json({ error: 'Unknown product.' }, 400);

  if (!env.STRIPE_SECRET_KEY) {
    return json({ error: 'Payments are not set up yet. Add your Stripe keys or keep TEST_MODE on.', code: 'payments_off' }, 501);
  }
  const priceId = env[product.priceEnv];
  if (!priceId) return json({ error: `Server is missing ${product.priceEnv}.` }, 500);

  try {
    const origin = env.APP_URL || new URL(request.url).origin;
    const url = await createCheckoutSession(env, { product, priceId, uid: data.uid, origin });
    return json({ url });
  } catch (e) {
    console.error(e);
    return json({ error: 'Checkout could not start. Try again.' }, 502);
  }
}
