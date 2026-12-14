// Prices shown in the UI are labels. The real charge comes from the Stripe Price ID in each env var.
// Keep the labels in sync with what you create in the Stripe dashboard.

export const PRODUCTS = [
  { id: 'check', name: 'Quick Check', kind: 'credits', credits: 3, priceLabel: '$2.99', note: '3 previews', priceEnv: 'STRIPE_PRICE_CHECK' },
  { id: 'decision', name: 'Cut Decision', kind: 'credits', credits: 12, priceLabel: '$7.99', note: '12 previews', priceEnv: 'STRIPE_PRICE_DECISION' },
  { id: 'weekly', name: 'Pro Weekly', kind: 'sub', period: 'week', priceLabel: '$6.99/week', note: 'Unlimited, fair use', priceEnv: 'STRIPE_PRICE_WEEKLY' },
  { id: 'annual', name: 'Pro Annual', kind: 'sub', period: 'year', priceLabel: '$39.99/year', note: 'Best value', priceEnv: 'STRIPE_PRICE_ANNUAL', highlight: true },
];

export const findProduct = (id) => PRODUCTS.find((p) => p.id === id) || null;

export const periodMs = (period) => (period === 'year' ? 366 : 7) * 864e5 + 864e5; // +1 day grace

export const publicProducts = () =>
  PRODUCTS.map(({ priceEnv, ...rest }) => rest);
