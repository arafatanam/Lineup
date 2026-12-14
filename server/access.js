// Paywall logic in one place.
// TEST_MODE=true  -> everything open, capped per user per UTC day (protects your AI allowance)
// TEST_MODE=false -> hard paywall: credits or an active plan required

export const isTestMode = (env) => String(env.TEST_MODE).toLowerCase() === 'true';

export async function getUser(env, uid) {
  return env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(uid).first();
}

export const planActive = (user) => !!user?.plan && (user.plan_expires_at || 0) > Date.now();

function startOfUtcDay() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime();
}

async function countSince(env, uid, since) {
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM generations WHERE user_id = ? AND created_at >= ?')
    .bind(uid, since)
    .first();
  return row?.n || 0;
}

export async function accessState(env, user) {
  if (isTestMode(env)) {
    const cap = Number(env.TEST_DAILY_CAP || 25);
    const used = await countSince(env, user.id, startOfUtcDay());
    return { testMode: true, planActive: false, access: used < cap, remainingToday: Math.max(0, cap - used) };
  }
  const active = planActive(user);
  return { testMode: false, planActive: active, access: active || user.credits > 0, remainingToday: null };
}

// Reserve one preview before calling the AI. Refund if the AI call fails.
export async function charge(env, user) {
  if (isTestMode(env)) {
    const state = await accessState(env, user);
    if (!state.access) {
      return { ok: false, status: 429, error: `Test mode limit reached (${env.TEST_DAILY_CAP || 25} per day). Resets at 00:00 UTC.` };
    }
    return { ok: true, mode: 'test' };
  }

  if (planActive(user)) {
    const cap = Number(env.PLAN_WEEKLY_CAP || 60);
    const used = await countSince(env, user.id, Date.now() - 7 * 864e5);
    if (used >= cap) return { ok: false, status: 429, error: `Fair-use limit reached: ${cap} previews per 7 days.` };
    return { ok: true, mode: 'plan' };
  }

  const res = await env.DB.prepare('UPDATE users SET credits = credits - 1 WHERE id = ? AND credits > 0').bind(user.id).run();
  if (res.meta.changes === 1) return { ok: true, mode: 'credit' };
  return { ok: false, status: 402, code: 'paywall', error: 'You are out of previews.' };
}

export async function refund(env, uid, mode) {
  if (mode === 'credit') {
    await env.DB.prepare('UPDATE users SET credits = credits + 1 WHERE id = ?').bind(uid).run();
  }
}
