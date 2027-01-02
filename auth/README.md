# some-uiux auth

The sign-in and tracking API behind the website's copy gate: a Cloudflare Worker running [Better Auth](https://www.better-auth.com) on D1. It is mounted on the site's own host by a route such as `example.com/api/*`, so the session cookie is first-party (`__Secure-` prefix, HttpOnly, Secure, SameSite=Lax); every other path stays with the static site.

It is a separate package with its own dependencies. The site talks to it with plain `fetch` (`src/lib/auth/**`, `src/components/auth/**`; see `INTEGRATION.md`). Without `NEXT_PUBLIC_AUTH_URL` the site has no gate at all, so forks and local development need none of this.

## What it serves

| Route | What |
| --- | --- |
| `GET /api/auth/ok` | Health check: `{"ok":true}` |
| `GET /api/auth/providers` | Live sign-in methods, e.g. `{"social":["github"],"magicLink":true,"adminEmail":true}`. A social provider appears once both its client id and secret are set; `magicLink` is true only when email reaches every reader (SMTP secrets set, or `EMAIL_ANY_RECIPIENT=1`). **The site enforces the copy gate only while `social` is non-empty or `magicLink` is true**, so adding credentials turns the gate on without a site rebuild. `adminEmail`: `ADMIN_EMAILS` addresses can always get a link. |
| `/api/auth/*` | Better Auth, only these endpoints (anything else is 404 before Better Auth runs): `sign-in/social`, `callback/{github,google}`, `sign-in/magic-link`, `magic-link/verify`, `get-session`, `sign-out`, `delete-user`, `error`, and the admin plugin's `admin/{list-users,ban-user,unban-user,revoke-user-sessions,remove-user,set-role}` |
| `GET/POST /api/sign-in/confirm` | Where the emailed link lands: a page with one button (GET) that posts the token (POST, same-origin only). Opening the link alone, as mail scanners do, signs nobody in and does not use the token up. |
| `POST /api/events` | Signed in, same origin, JSON ≤ 1 KB (read with a byte limit), 60 a minute per user. Body: `{"type":"copy_code","item":"dot-ripple","kind":"source"}` (kinds: `source`, `example`, `file`, `prompt`, `markdown`, `ai_handoff`, and for a style kit, item `kit-<id>`, `kit_prompt`, `kit_command`), `{"type":"star_prompt_shown"}` or `{"type":"star_prompt_clicked"}`. `sign_in` events are written by the server. |
| `POST /api/hits` | Anonymous daily totals, no session needed: same origin, JSON ≤ 1 KB, 60 a minute per address. Body `{"type":"kit_view","key":"kit-night-glow","detail":"start"}`; the types and what each carries are the list in `src/hits.ts`. Answers 204 also when it does not count: crawlers, a browser sending `Sec-GPC: 1`, an address past its limit. |
| `/r/kit-*`, `/kits.json`, `/kits/md/*` | The style kits' files: the origin's answer, unchanged, and one `kit_fetch` counted after it is sent, by file and by who asked (`tool`, `agent`, `browser`, `crawler`). An address counts once a minute per file, because the shadcn CLI fetches a file two or three times for one install. |
| `GET /api/admin/overview?days=7\|30\|90` | Totals for the range (default 30) with the preceding window's counts, returning users, copies by kind, funnel (distinct users per event type), new users and copies per day, sign-ins by method, top items, star prompt conversion |
| `GET /api/admin/items?days=7\|30\|90` | Every copied item, most copied first: copies, distinct users, last copy, kinds (prompts copied without an account as `prompt_anonymous`) and a per-day series |
| `GET /api/admin/kits?days=7\|30\|90` | Style kits: visits and where they came from, copies with and without an account, copies that stopped at the sign-in, downloads, shares, votes, sign-ups by page, and the copy rate of kits against single items. Without the admins' own copies |
| `GET /api/admin/users?q=&sort=created\|lastSeen\|copies\|email\|name&dir=asc\|desc&limit=&offset=` | Users with providers, copies and last seen |
| `GET /api/admin/users/:id` | One user: profile with ban expiry, stats, live sessions (addresses masked to `a.b.c.x` / first three IPv6 groups, the caller's own marked `current`), top 10 items, newest 50 events |
| `DELETE /api/admin/sessions/:id` | Signs one session out; same origin only, never the caller's own (409 `own_session`) |
| `GET /api/admin/events?type=&user=&before=&limit=` | Event log, newest first (`nextBefore` pages back) |
| `GET /api/admin/audit?before=&limit=` | Admin audit log, newest first: role changes, bans, unbans, session revokes, removals, exports |
| `GET /api/admin/system` | Mail sent today against the daily cap, sign-in methods, live sessions, table sizes, admins (configured / signed up), non-secret config |
| `GET /api/admin/export?table=users\|events` | CSV download |

**Anonymous totals.** `hits` holds one number per day, type, key and detail, and nothing about who was counted. The address of a request goes to the rate limiter and, for a download, into a cache entry that lives one minute, both as a salted hash. A day holds at most 5,000 rows. To stop counting downloads, remove the three kit routes from `wrangler.jsonc` and deploy: the static site answers them again.

**Audit.** Better Auth's `admin/{set-role,ban-user,unban-user,revoke-user-sessions,remove-user}` and the Worker's own session revoke and CSV export are written to `admin_audit` after they succeed, with the actor and target emails copied in, so entries outlive the accounts they name. The daily cron never deletes them.

**Accounts.** Admin routes check the `admin` role on a fresh (uncached) session. Addresses in the `ADMIN_EMAILS` secret get the role on sign-in, only once the address is verified. Google, GitHub and the magic link reach the same user only when the provider reports the email verified; no provider is trusted blindly. Names are cut to 100 characters, profile pictures are kept only from GitHub's and Google's avatar hosts, and profile editing (`/update-user`) is closed.

**Email.** By SMTP when `SMTP_USER`/`SMTP_PASS` are set (implicit TLS on port 465 only), else Cloudflare Email Service (the `send_email` binding). While email does not reach everyone, only `ADMIN_EMAILS` addresses get a link, and every address gets the same answer, so the admin list cannot be probed. Caps: 10 sign-in emails per address per UTC day and a daily total (`MAIL_DAILY_CAP`, default 400 with SMTP, 200 otherwise); past either, requests fail with `EMAIL_SEND_FAILED`.

**Limits.** Sign-in paths are rate limited per client IP in D1 under an HMAC of the IP (never the raw address, rows deleted daily): 3 magic-link requests a minute, 10 social starts, 10 link confirmations. Other Better Auth calls use the `AUTH_LIMITER` binding (120 a minute, no database write); `get-session` is not counted. At most 3 sign-in emails a minute per address (`EMAIL_LIMITER`), 60 events a minute per user (`EVENTS_LIMITER`). Sessions store no IP address or user agent.

**Daily cron** (03:17 UTC): drops expired verification tokens, expired sessions, day-old rate-limit rows and old mail counters.

## Deploy your own

1. In `wrangler.jsonc`, set your host in `routes`, `BETTER_AUTH_URL` and the sender in `EMAIL_FROM` / `allowed_sender_addresses`.
2. ```bash
   cd auth && npm install
   npx wrangler d1 create some-uiux-auth          # put the id in wrangler.jsonc
   npm run migrate:remote
   openssl rand -base64 32 | tr -d '\n' | npx wrangler secret put BETTER_AUTH_SECRET
   printf '%s' 'admin@example.com' | npx wrangler secret put ADMIN_EMAILS
   npx wrangler deploy
   curl https://example.com/api/auth/ok
   ```
3. Email: `npx wrangler email sending enable example.com` (adds SPF/DKIM/DMARC). On the Workers Free plan Cloudflare only reaches the account's verified addresses, which is enough for admin sign-in. For every reader, either set SMTP (`SMTP_USER=… SMTP_PASS=… bash scripts/set-smtp.sh`; with Gmail, create an app password at <https://myaccount.google.com/apppasswords>, ideally for a mailbox used only for sending), or move to Workers Paid and set `EMAIL_ANY_RECIPIENT` to `"1"`.
4. GitHub sign-in: create an OAuth app at <https://github.com/settings/applications/new> with the callback `https://example.com/api/auth/callback/github`, generate a client secret, then `GITHUB_CLIENT_ID=… GITHUB_CLIENT_SECRET=… SITE=https://example.com bash scripts/set-oauth.sh`.
5. Google sign-in: in <https://console.cloud.google.com/auth/overview>, fill in Branding (home page, privacy policy `/account#privacy`, authorized domain), set Audience to External and publish (the default `openid email profile` scopes need no review), then **Clients → Create client**: *Web application*, JavaScript origin `https://example.com`, redirect URI `https://example.com/api/auth/callback/google`. Then `GOOGLE_CLIENT_ID=… GOOGLE_CLIENT_SECRET=… bash scripts/set-oauth.sh`.
6. Build the site with `NEXT_PUBLIC_AUTH_URL=/api/auth`. The gate turns on by itself once step 3, 4 or 5 gives every reader a way in; if the Worker cannot be reached, copies go through.

## Develop

```bash
cd auth
npm install
cp .dev.vars.example .dev.vars        # set BETTER_AUTH_SECRET (openssl rand -base64 32) and ADMIN_EMAILS
npm run migrate:local
npm run dev                           # http://localhost:8787, DEV_OUTBOX=1 keeps magic links in memory (and counts as public email)
bash scripts/smoke-local.sh           # magic-link sign-in, confirm page, cookie, events, admin checks against the dev Worker
npm test                              # vitest in the Workers runtime (Miniflare), with a fake SMTP server and stubbed GitHub
npm run typecheck
```

`npm run dev` passes `--local-upstream localhost:8787`: without it `wrangler dev` rewrites the Host and Origin headers to the production route and Better Auth rejects the origin. With `DEV_OUTBOX=1` (only in `.dev.vars`), magic links are not emailed: `GET /api/_dev/outbox?email=…` returns the last one, on localhost only.

To use it from the site's dev server (http://localhost:3200), keep `TRUSTED_ORIGINS=http://localhost:3200` in `.dev.vars` and open any page with `?auth=http://localhost:8787/api/auth` (development builds only; `?auth=off` clears it).

After upgrading `better-auth` or adding a plugin, `npm run schema:print` prints the SQL Better Auth expects; write the difference as the next migration. On a mismatch Better Auth refuses requests (500) and logs what is missing (`npx wrangler tail`).

## Files

- `src/index.ts` routes, path allow-list, confirm page, events, CORS for local dev, cron
- `src/auth.ts` Better Auth options: providers, linking, magic link, admin role, profile limits, hooks, mail caps
- `src/admin.ts` admin API and CSV export · `src/audit.ts` admin audit entries · `src/events.ts` event validation · `src/hits.ts` anonymous totals and the kit files
- `src/mail.ts` SMTP (`worker-mailer` over Workers TCP sockets) or Cloudflare Email Service · `src/email.ts` sign-in email · `src/confirm.ts` confirm page
- `src/rate-limit.ts` limiter storage (D1 for sign-in paths, the binding elsewhere) and daily mail caps
- `migrations/` D1 schema · `test/` Worker tests · `scripts/` OAuth and SMTP secrets, local smoke test, schema printer
