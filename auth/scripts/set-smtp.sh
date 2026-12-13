#!/usr/bin/env bash
# Turns on public email sign-in through SMTP (default: Gmail with an app password, 500 emails a day, any recipient).
# Prefer a mailbox made for sending (not a personal one): it signs every sign-in email. Port 465 (implicit TLS) only.
# Values are piped to `wrangler secret put` (each one deploys a new version), never echoed or written to disk.
#
#   SMTP_USER=sender@gmail.com SMTP_PASS='abcd efgh ijkl mnop' bash scripts/set-smtp.sh
#
# Optional: SMTP_HOST (default smtp.gmail.com), SMTP_PORT (default 465), SMTP_FROM (default "some-uiux <SMTP_USER>";
# Gmail only sends as the account itself or one of its verified "Send mail as" aliases).
# To go back to Cloudflare Email Service: npx wrangler secret delete SMTP_PASS
set -euo pipefail
cd "$(dirname "$0")/.."
export WRANGLER_HIDE_BANNER=true

: "${SMTP_USER:?set SMTP_USER, e.g. sender@gmail.com}"
: "${SMTP_PASS:?set SMTP_PASS to the 16-character app password}"
SMTP_PASS="${SMTP_PASS// /}" # Google shows app passwords in groups of four
SMTP_HOST="${SMTP_HOST:-smtp.gmail.com}"
SMTP_PORT="${SMTP_PORT:-465}"
[[ "$SMTP_PORT" == 465 ]] || { echo "error: the Worker only sends over implicit TLS (port 465)" >&2; exit 1; }
SMTP_FROM="${SMTP_FROM:-some-uiux <$SMTP_USER>}"

for name in SMTP_HOST SMTP_PORT SMTP_USER SMTP_FROM SMTP_PASS; do
  printf '%s' "${!name}" | npx wrangler secret put "$name" >/dev/null
  echo "saved $name"
done

SITE="${SITE:-https://someuiux.ventrarocket.vn}"
echo "live providers: $(curl -s "$SITE/api/auth/providers")"
echo "test it: open the site, Sign in, and ask for a link to an address outside ADMIN_EMAILS."
