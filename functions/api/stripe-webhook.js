import { verifyStripeSignature } from '../../server/stripe.js';
import { findProduct, periodMs } from '../../server/products.js';

// Stripe -> POST /api/stripe-webhook
// Events to enable: checkout.session.completed, invoice.paid, customer.subscription.deleted
export async function onRequestPost({ request, env }) {
  const payload = await request.text();
  const ok = await verifyStripeSignature(payload, request.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET);
  if (!ok) return new Response('Bad signature', { status: 400 });

  const event = JSON.parse(payload);
  const fresh = await env.DB.prepare('INSERT OR IGNORE INTO stripe_events (id, type, created_at) VALUES (?, ?, ?)')
    .bind(event.id, event.type, Date.now())
    .run();
  if (fresh.meta.changes === 0) return new Response('duplicate');

  const obj = event.data.object;

  if (event.type === 'checkout.session.completed') {
    const uid = obj.metadata?.user_id || obj.client_reference_id;
    const product = findProduct(obj.metadata?.product_id);
    const email = obj.customer_details?.email || null;
    if (uid && product?.kind === 'credits') {
      await env.DB.prepare('UPDATE users SET credits = credits + ?, email = COALESCE(email, ?) WHERE id = ?')
        .bind(product.credits, email, uid)
        .run();
    } else if (uid && product?.kind === 'sub') {
      await env.DB.prepare(
        'UPDATE users SET plan = ?, plan_expires_at = ?, stripe_customer_id = ?, stripe_subscription_id = ?, email = COALESCE(email, ?) WHERE id = ?'
      )
        .bind(product.id, Date.now() + periodMs(product.period), obj.customer || null, obj.subscription || null, email, uid)
        .run();
    }
  }

  if (event.type === 'invoice.paid') {
    const subId = obj.subscription || obj.parent?.subscription_details?.subscription;
    const end = obj.lines?.data?.[0]?.period?.end;
    if (subId && end) {
      await env.DB.prepare('UPDATE users SET plan_expires_at = ? WHERE stripe_subscription_id = ?')
        .bind(end * 1000 + 864e5, subId)
        .run();
    }
  }

  if (event.type === 'customer.subscription.deleted') {
    await env.DB.prepare('UPDATE users SET plan = NULL, plan_expires_at = NULL WHERE stripe_subscription_id = ?').bind(obj.id).run();
  }

  return new Response('ok');
}
