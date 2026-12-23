# Seed Journal

Seed Journal is a private reflection ritual centered on a living, procedural
sakura tree. Sign in with Google or Apple. Entries are encrypted at rest in
Cloudflare D1 and stay private to your signed-in account.

## Product shape

- Google and Apple sign-in with account-scoped records
- Session-wrapped AES-GCM journal keys (no passphrase to remember)
- Deterministic, local reflection prompts with no paid AI dependency
- Living Sakura hero on a Japanese zen micro-stage; static seed mark if WebGL is unavailable
- Journaling-as-nurture: every intentional complete grows the same companion (equal memory petal + surrounding life) — never streaks, XP, or grades
- Encrypted autosave, local search, export, revisit, and deletion flows
- Continuous product film (home ↔ ritual ↔ reveal ↔ archive) with springy controls and reduced-motion support

## Development

Requires Node.js `>=22.13.0`.

```bash
npm install
npm run db:migrate
npm run dev
```

Production deploy:

```bash
npm run build
npx wrangler d1 migrations apply seedjournal --remote
npx wrangler secret put ACCOUNT_WRAP_KEY
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put APPLE_CLIENT_ID
npx wrangler secret put SEED_JOURNAL_PREVIEW_KEY
npx wrangler deploy --config dist/server/wrangler.json
```

Open [http://127.0.0.1:3000/welcome](http://127.0.0.1:3000/welcome). Outside production, “Continue in this garden” opens a local session. Google and Apple appear only when `GOOGLE_CLIENT_ID` and `APPLE_CLIENT_ID` are set in the Worker environment. Put those in `.dev.vars` locally. That file is gitignored.

Until Google and Apple are configured, production can open a shared test garden when `SEED_JOURNAL_PREVIEW_KEY` is set to at least 24 characters. The welcome page then asks for that key. Do not commit the key. Remove the secret when public sign-in is ready.

Production also needs `ACCOUNT_WRAP_KEY`: a 32-byte key, base64-encoded, stored as a Worker secret. It wraps each account data key. Do not commit it. Entries are encrypted at rest; a signed-in session can open them. This is not a zero-knowledge vault.

Lab routes (`/living-sakura`, `/img2threejs`) stay available in development and return not-found in production. Set `SEED_JOURNAL_LAB=1` only when a production-like build must expose those founder surfaces.

```bash
npm test
npm run verify
```

Generate a migration after changing `db/schema.ts`:

```bash
npm run db:generate
```

Checked-in SQL lives in `drizzle/`. Apply those migrations to local Miniflare with `npm run db:migrate` before signing in. Production uses D1 database `seedjournal`. Do not commit `.dev.vars`, `.wrangler/`, or still-pack PNGs.
