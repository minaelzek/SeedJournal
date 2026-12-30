# Seed Journal security

This note is the threat-model summary for the private encrypted journal. It is written for operators and reviewers. Product wording for users lives on `/privacy` and `/terms`.

## What we protect

- Journal plaintext never leaves the signed-in browser except as ciphertext, or as a file the user chose to download.
- Account data keys are wrapped with `ACCOUNT_WRAP_KEY` and stored in D1. The wrap key is a Worker secret. Losing or rotating it without a rewrap makes existing journals unreadable.
- Session cookies are HttpOnly. Production accepts only `__Host-` cookies.

## Trust boundaries

| Boundary | Trust |
| --- | --- |
| Browser | Encrypts and decrypts entries. Holds the raw account data key only while the garden is unlocked. |
| Worker | Authenticates the session, stores ciphertext and metadata, unwraps the account data key for a signed-in bootstrap. |
| D1 | Stores accounts, sessions, wrapped keys, ciphertext, IVs, revisions, timestamps, growth events, and short-lived rate-limit rows. |
| Google / Apple | Issue ID tokens. The Worker verifies signature, issuer, audience, expiry, issued-at, subject, and nonce. |
| Operator | Can unwrap account data keys with `ACCOUNT_WRAP_KEY`. This is account-private storage, not a lock the operator cannot open. |

## Entry encryption invariant

Entry ciphertext uses AES-256-GCM. Additional authenticated data is exactly:

```
SeedJournal|entry|1|{accountId}|{entryId}|{revision}
```

That format is frozen. Changing it would make existing entries undecryptable.

## Sessions and sign-in

- Session tokens are 32 random bytes, stored as SHA-256 hashes.
- Cookies: `HttpOnly`, `Secure` in production, `SameSite=Lax` for the session, `SameSite=Strict` for CSRF.
- Absolute lifetime: 30 days. Idle lifetime: 12 hours.
- Sign-in rotates the session presented by that browser. Sign-out deletes the server row.
- Mutations require JSON, a trusted Origin, same-origin Fetch metadata when present, and a double-submit CSRF token compared in constant time.
- Preview-key login is off unless `SEED_JOURNAL_PREVIEW_KEY` is set. Comparison hashes both sides. `/api/auth/preview-session` and `/api/auth/social` share a strict per-IP limit.

## Headers

Every Worker response gets CSP (nonce for scripts), HSTS on HTTPS, `X-Content-Type-Options`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, COOP `same-origin-allow-popups`, and CORP `same-origin`. `style-src` keeps `'unsafe-inline'` because the Google button injects styles that are not nonce-aware. `workers.dev` HSTS omits `includeSubDomains` so this Worker cannot pin Cloudflare's shared suffix.

## Residual risk

- The operator wrap key can open journals. Say so on the privacy page.
- D1 Time Travel keeps platform snapshots for 30 days after deletion.
- A preview garden is shared by anyone with the preview key.
- Dictation audio is handled by the browser vendor, not by Seed Journal.
- Google and Apple scripts load from those vendors. Subresource Integrity hashes are not pinned because those files change without a Seed Journal release.

## Reporting

Open a report at [github.com/minaelzek/SeedJournal](https://github.com/minaelzek/SeedJournal). Do not paste journal plaintext, session cookies, or wrap keys into a public issue.
