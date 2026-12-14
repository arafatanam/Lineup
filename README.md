# Lineup

**Live:** https://lineup-cuts.pages.dev (every push to `main` deploys automatically)

See your next haircut on your own face, then hand your barber the card.

Lineup reads one selfie, works out face shape and hair texture, picks 4 cuts that fit, generates a photoreal preview and turns it into a barber card with guard numbers, fade height, top length and the exact words to ask for.

**Stack:** React + Vite frontend, Cloudflare Pages Functions API, D1 (database), R2 (photos), Gemini (face analysis), Workers AI (previews), Stripe (payments). Everything runs on Cloudflare.

---

## How it works

```
Selfie ──► /api/analyze ──► Gemini text model ──► face shape, texture, 4 picks
                │
                └─► original saved to R2 (private)

Pick cut + color ──► /api/generate ──► charge 1 preview ──► FLUX.2 (Workers AI)
                                             │                     │
                                      refund on failure     preview saved to R2

Preview ──► before/after slider ──► barber card PNG (drawn in the browser)
```

| Folder | What lives there |
|---|---|
| `src/` | React app: hero, picker, result, paywall, history |
| `src/card.js` | Draws the 1080x1350 barber card on a canvas |
| `functions/api/` | One file per API route (Cloudflare Pages Functions) |
| `server/` | Shared server code: AI, paywall, sessions, Stripe |
| `shared/catalog.js` | The 12 cuts and 6 colors, used by both sides |
| `schema.sql` | D1 tables |

### API routes

| Route | Method | Purpose |
|---|---|---|
| `/api/me` | GET | Credits, plan, test mode, products |
| `/api/analyze` | POST | Upload selfie, get face analysis + 4 picks |
| `/api/generate` | POST | Make one preview (costs 1 credit) |
| `/api/history` | GET | Last 50 previews |
| `/api/image/*` | GET | Private image, owner only |
| `/api/checkout` | POST | Start Stripe Checkout |
| `/api/stripe-webhook` | POST | Stripe events (credits, plans) |
| `/api/account` | DELETE | Delete all photos and the account |

---

## 1. Run it locally

You need Node 20+ and a free Cloudflare account.

```bash
npm install
npx wrangler login

# Create the database and bucket once
npx wrangler d1 create lineup-db          # copy the database_id into wrangler.toml
npx wrangler r2 bucket create lineup-photos
npm run db:local                          # creates tables in the local DB

# Secrets for local dev
cp .dev.vars.example .dev.vars            # then add GEMINI_API_KEY and SESSION_SECRET
```

Get a Gemini key at https://aistudio.google.com/apikey. The free tier covers face analysis, but Google may use free-tier photos to improve its products. Enable billing before a public launch. Previews run on Workers AI and need no key.

Run two terminals:

```bash
npm run dev:api   # API + built app on http://localhost:8788
npm run dev       # live-reload UI on http://localhost:5173 (forwards /api to 8788)
```

## 2. Push to GitHub

```bash
git init && git add . && git commit -m "Lineup v0.1"
git branch -M main
git remote add origin https://github.com/<you>/lineup.git
git push -u origin main
```

`.dev.vars` is in `.gitignore`. Never commit it.

## 3. Deploy on Cloudflare Pages

1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → pick the repo.
2. Build settings: framework **None**, build command `npm run build`, output directory `dist`.
3. Run `npm run db:remote` once to create the tables in production.
4. Bindings come from `wrangler.toml` (D1 `DB`, R2 `BUCKET`, plain vars). Check them under **Settings → Bindings**.
5. **Settings → Variables and Secrets**, add as encrypted secrets:
   - `GEMINI_API_KEY`
   - `SESSION_SECRET` (any random string, 32+ characters)
6. Deploy. Every push to `main` redeploys.

## 4. R2 auto-delete (privacy promise)

The privacy page says originals delete after 90 days. Make that true:
R2 → `lineup-photos` → **Settings → Object lifecycle rules** → add rule: prefix `u/`, delete after 90 days.

---

## Paywall and test mode

| `TEST_MODE` | Behavior |
|---|---|
| `"true"` (default) | Everything open. Each user gets `TEST_DAILY_CAP` previews per UTC day (default 25) so testers can't drain your AI allowance. |
| `"false"` | Hard paywall. No upload without credits or an active plan. |

Change it in `wrangler.toml` under `[vars]`, commit and push.

### Turning payments on (Stripe)

1. In Stripe, create 4 Prices that match `server/products.js`:

   | Product id | Type | Suggested price |
   |---|---|---|
   | `check` | One-time | $2.99 for 3 previews |
   | `decision` | One-time | $7.99 for 12 previews |
   | `weekly` | Recurring weekly | $6.99 |
   | `annual` | Recurring yearly | $39.99 |

2. Add secrets in Cloudflare: `STRIPE_SECRET_KEY`, `STRIPE_PRICE_CHECK`, `STRIPE_PRICE_DECISION`, `STRIPE_PRICE_WEEKLY`, `STRIPE_PRICE_ANNUAL`, `APP_URL` (your live URL).
3. Stripe → **Developers → Webhooks** → endpoint `https://<your-domain>/api/stripe-webhook` with events `checkout.session.completed`, `invoice.paid`, `customer.subscription.deleted`. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
4. Set `TEST_MODE = "false"`.

If you change prices, update `priceLabel` in `server/products.js` so the paywall shows the right amount.

---

## Costs (check current pricing before launch)

| Item | Approx. cost |
|---|---|
| Face analysis (`gemini-3.5-flash-lite`) | well under $0.01 |
| One preview (`flux-2-klein-4b` on Workers AI) | about 126 neurons: roughly 79 free per day for the whole account, then about $0.0014 (needs Workers Paid) |
| One preview (`gemini-3.1-flash-image`, optional) | roughly $0.04 to $0.07, no free tier |
| R2 storage | $0.015 per GB-month, free egress |
| Pages, Functions, D1 | free tier covers early traffic |

Margin check for the $7.99 pack, if previews run on Gemini: 12 previews x $0.07 = $0.84 AI cost. Stripe takes about $0.53. You keep about $6.60.

The weekly plan is "unlimited" with a fair-use cap (`PLAN_WEEKLY_CAP`, default 60 per 7 days). At Gemini's $0.07 per preview, a user who hits the cap costs $4.20 a week against $6.99. Watch this number.

## Swapping models

Models are env vars, so no code changes. An `IMAGE_MODEL` starting with `@cf/` runs on Workers AI, anything else runs on Gemini (for example `gemini-3.1-flash-image`, which needs billing):

```toml
IMAGE_MODEL       = "@cf/black-forest-labs/flux-2-klein-4b"
GEMINI_TEXT_MODEL = "gemini-3.5-flash-lite"
```

Google retires older model IDs on a schedule. Check https://ai.google.dev/gemini-api/docs/models every few months.

---

## Known gaps before you charge real money

1. **No login.** Accounts live in a cookie. If a paying user clears cookies or switches phones, their credits are gone. Add email magic-link login (store `email` on the user, already a column) before turning `TEST_MODE` off.
2. **Stripe and Bangladesh.** Stripe does not onboard Bangladeshi businesses directly. Options: a US LLC (Stripe Atlas), or a merchant of record like Paddle or Lemon Squeezy. Payment code sits in `server/stripe.js` and `functions/api/checkout.js`, so a swap touches only those two files.
3. **Accuracy.** AI previews can drift on hairline and curl pattern. The card footer says so. Test on 20+ real faces across skin tones and textures before marketing claims.
4. **Rate limiting.** Test mode caps per user, but a script can mint new cookies. Add Cloudflare Turnstile on upload if you see abuse.

## Local mock for testing without a Gemini key

Set `GEMINI_BASE_URL` in `.dev.vars` to a local server that mimics the Gemini `generateContent` response. Leave it unset in production.
