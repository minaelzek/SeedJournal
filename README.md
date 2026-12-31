# Seed Journal

Seed Journal is a private reflection ritual centered on a living, procedural
sakura tree. Sign in with Google or Apple. Entries are encrypted at rest in
Cloudflare D1 and stay private to your signed-in account.

## Product shape

- Google and Apple sign-in with account-scoped records
- Session-wrapped AES-GCM journal keys (no passphrase to remember)
- Deterministic, local reflection prompts with no paid AI dependency
- Living Sakura v2 hero on a Japanese zen micro-stage; static seed mark if WebGL is unavailable
- Journaling-as-nurture: every intentional complete grows the same companion (equal memory petal + surrounding life) — never streaks, XP, or grades
- Encrypted autosave, local search, passphrase-wrapped export, restore, revisit, and deletion flows
- Continuous product film (home ↔ ritual ↔ reveal ↔ archive) with springy controls and reduced-motion support

## Development

Requires Node.js `>=22.13.0`.

```bash
npm install
npm run db:migrate
npm run dev
```

`npm run dev` applies local D1 migrations first. On a fresh machine that is what creates the account tables. `npm run db:migrate` does only that step.

Open [http://127.0.0.1:3000/welcome](http://127.0.0.1:3000/welcome). On loopback, outside a production build, “Continue in this garden” opens a local session. That path is refused for any other host. Google and Apple appear only when `GOOGLE_CLIENT_ID` and `APPLE_CLIENT_ID` are set in the Worker environment. Until those values exist, the welcome page hides those buttons.

## Environment

Put local values in `.dev.vars`. That file is gitignored.

| Name | Required | Purpose |
| --- | --- | --- |
| `ACCOUNT_WRAP_KEY` | Production | 32 random bytes, standard base64. Wraps every account data key. Losing it makes existing journals unreadable. Do not use the development wrap key. `openssl rand -base64 32` |
| `GOOGLE_CLIENT_ID` | When Google sign-in is on | Google Identity Services OAuth client id. The ID-token button flow does not need a Google client secret. |
| `APPLE_CLIENT_ID` | When Apple sign-in is on | Apple Services ID. The popup ID-token flow does not need an Apple private key. |
| `SEED_JOURNAL_DEV_AUTH` | Never in production | `1` enables the local garden even when `NODE_ENV` is not `development`. Ignored when `NODE_ENV` is `production`. Do not set it on a public host. |
| `SEED_JOURNAL_ALLOWED_ORIGINS` | No | Comma-separated extra `https` origins for a custom-domain cutover. Leave unset while the only public host is this Worker's `workers.dev` URL. |
| `SEED_JOURNAL_PREVIEW_KEY` | Never by default | At least 24 characters. When set, the welcome page asks for that key and opens a shared test garden. Remove the secret when Google and Apple sign-in are ready. Do not commit the key. |

A production build refuses the shared local account, client-supplied `oai-authenticated-user-id` headers, and the built-in development wrap key. `npm run dev` binds to `127.0.0.1` so those local paths stay on this machine.

Lab routes (`/living-sakura`, `/img2threejs`) stay available in development and return not-found in production. Set `SEED_JOURNAL_LAB=1` only when a production-like build must expose those founder surfaces.

```bash
npm test
npm run verify
npm run test:e2e
npm run test:live
```

End-to-end tests run against a production Worker build on local HTTPS, with desktop `1440x900` and mobile `390x844` projects. Visual baselines live in `tests/e2e/__screenshots__/`. After a deliberate UI change from any track, regenerate them with one command:

```bash
npm run test:e2e:update-snapshots
```

`npm run test:live` points at `SEED_JOURNAL_LIVE_URL` (default: the workers.dev production host) and reads `SEED_JOURNAL_PREVIEW_KEY` from the environment. The key is never logged. The script deletes every journal entry it creates.

Generate a migration after changing `db/schema.ts`:

```bash
npm run db:generate
```

Checked-in SQL lives in `drizzle/`. Do not commit `.dev.vars`, `.wrangler/`, or still-pack PNGs.

## Deploy (Cloudflare Workers)

The deploy target is Cloudflare Workers on the free `workers.dev` hostname,
plus the D1 database `seedjournal`
(`7dec0e1e-ac67-46ac-9a6a-ad1ab91fae68`) in account
`7642aefd370cf6a69cd4130786ea06cc`. The binding name is `DB`. Static files
use the `ASSETS` binding. `.openai/hosting.json` is a retired ChatGPT Sites
record and is not deployed. There is no custom domain yet. `workers_dev = true`
and `preview_urls = true` in `wrangler.toml`.

Pushes to `main` run `.github/workflows/deploy.yml`: verify, apply remote D1
migrations, then `wrangler deploy`. Pull requests upload a preview Worker
version with `wrangler versions upload --preview-alias pr-<number>` and do not
move production traffic.

Add these GitHub Actions repository secrets (do not commit them):

| Secret | Purpose |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Token with Workers Scripts Edit, Workers D1 Edit, and Account Settings Read |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account id `7642aefd370cf6a69cd4130786ea06cc` |

The workflow never runs `wrangler secret put` or `wrangler secret delete`.
Existing Worker secrets `ACCOUNT_WRAP_KEY` and `SEED_JOURNAL_PREVIEW_KEY`
stay in place across deploys.

From a machine that is logged in with Wrangler:

```bash
npm run build
npx wrangler d1 migrations apply seedjournal --remote
npx wrangler secret put ACCOUNT_WRAP_KEY
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put APPLE_CLIENT_ID
npx wrangler deploy --config dist/server/wrangler.json
```

### Runbook: deploy and rollback

1. Confirm `npm run verify` is green on the commit you intend to ship.
2. Merge to `main`. The deploy workflow applies `drizzle/` migrations, then
   deploys `dist/server/wrangler.json`.
3. Confirm `GET /healthz` and `GET /api/health` return `{"ok":true,"database":"up"}`.
4. Confirm `/manifest.webmanifest` and `/robots.txt` still return 200.

One-command rollback of Worker code (D1 is not reset):

```bash
npm run build
npm run rollback
```

To restore a specific version:

```bash
npx wrangler versions list --name seed-journal
npm run rollback -- <VERSION_ID>
```

`wrangler rollback` creates a new deployment at 100% of the selected version.
Roll back application code only. Do not reset D1 as part of an application
rollback. After rollback, confirm `/healthz` again.

`wrangler deploy` prints the live origin, shaped like
`https://seed-journal.<account-subdomain>.workers.dev`. Use that exact origin.
Do not register `https://workers.dev` or a wildcard.

### Google and Apple sign-in

The live origin is `https://seed-journal.mina-playundercut.workers.dev`.
Register that exact origin. Do not register `https://workers.dev` or a wildcard.
The browser buttons stay hidden until the matching Worker secret is set.

Google:

1. Google Cloud Console → APIs & Services → Credentials → Create OAuth client ID → Web application.
2. Authorized JavaScript origins: `https://seed-journal.mina-playundercut.workers.dev`
3. Authorized redirect URIs: `https://seed-journal.mina-playundercut.workers.dev`
4. `npx wrangler secret put GOOGLE_CLIENT_ID` and paste the client id.
5. Redeploy if the Worker was already live. The welcome page then shows the Google button.

The Google button uses Google Identity Services and returns an ID token. Seed Journal verifies the signature against Google's JWKS, then checks issuer (`https://accounts.google.com` or `accounts.google.com`), audience (the client id), expiry, issued-at, subject, and a one-time nonce bound to an HttpOnly cookie. A Google client secret is not used.

Apple:

1. Apple Developer → Certificates, Identifiers & Profiles → Identifiers → Services IDs. Create a Services ID and enable Sign in with Apple.
2. Configure Sign in with Apple for that Services ID. Domains: `seed-journal.mina-playundercut.workers.dev`. Return URLs: `https://seed-journal.mina-playundercut.workers.dev`
3. `npx wrangler secret put APPLE_CLIENT_ID` and paste the Services ID.
4. Redeploy if needed. The welcome page then shows Continue with Apple.

The Apple button uses Sign in with Apple JS with `redirectURI` set to `window.location.origin` and a one-time nonce. The Worker verifies the ID token against Apple's JWKS, issuer `https://appleid.apple.com`, audience (the Services ID), expiry, issued-at, subject, and nonce. An Apple `.p8` key is not required for this popup ID-token flow.

If you later add a custom domain, register that `https` origin in both consoles next to the workers.dev origin.

Mutations accept that request's own `Origin`. A different `*.workers.dev` host
is rejected. HSTS on `workers.dev` is `max-age=31536000` with no
`includeSubDomains`, because this hostname sits on Cloudflare's shared suffix.
`workers.dev` is already HTTPS-only.

`ACCOUNT_WRAP_KEY` is 32 random bytes of standard base64
(`openssl rand -base64 32`). Store a copy outside the repo. The GitHub deploy
workflow applies migrations before `wrangler deploy`. For a manual deploy, run
the migrations command before the first deploy and again whenever `drizzle/`
changes. Confirm `/healthz` and `/api/health` return
`{"ok":true,"database":"up"}` after the Worker is live.

Until Google and Apple are configured, production can open a shared test garden
only when `SEED_JOURNAL_PREVIEW_KEY` is set as a Worker secret. Preview mode is
never enabled by default.

### Adding a custom domain later

1. Uncomment the `[[routes]]` example in `wrangler.toml` and set the hostname.
2. Add that `https` origin in Google and Apple next to the workers.dev origin.
3. Deploy again. Requests to the custom domain are trusted as their own
   origin, and HSTS on that hostname includes `includeSubDomains`.
4. Leave `workers_dev = true` until you want the workers.dev URL to stop.
5. Set `SEED_JOURNAL_ALLOWED_ORIGINS` only if a page on one host must send
   credentialed mutations to the other during the cutover.
