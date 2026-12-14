import { json } from '../../server/util.js';
import { getUser, accessState } from '../../server/access.js';
import { publicProducts } from '../../server/products.js';

export async function onRequestGet({ env, data }) {
  const user = await getUser(env, data.uid);
  const state = await accessState(env, user);
  return json({
    userId: user.id.slice(0, 8),
    credits: user.credits,
    plan: user.plan,
    planActive: state.planActive,
    testMode: state.testMode,
    access: state.access,
    remainingToday: state.remainingToday,
    paymentsEnabled: !!env.STRIPE_SECRET_KEY,
    products: publicProducts(),
  });
}
