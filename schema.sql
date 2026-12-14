-- Lineup D1 schema. Run once per database:
--   npx wrangler d1 execute lineup-db --local  --file=schema.sql
--   npx wrangler d1 execute lineup-db --remote --file=schema.sql

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  credits INTEGER NOT NULL DEFAULT 0,
  plan TEXT,
  plan_expires_at INTEGER,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  email TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  analysis TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS generations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  photo_id TEXT NOT NULL,
  cut_id TEXT NOT NULL,
  color_id TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  charge_mode TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS stripe_events (
  id TEXT PRIMARY KEY,
  type TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_photos_user ON photos (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_gen_user ON generations (user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_users_sub ON users (stripe_subscription_id);
