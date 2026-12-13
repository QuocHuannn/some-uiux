#!/usr/bin/env bash
# End-to-end check against `wrangler dev` (DEV_OUTBOX=1 in .dev.vars): magic-link sign-in, session cookie,
# /api/events auth + validation, and the admin API for a member and an admin. Uses fresh addresses each run.
#   npm run migrate:local && npx wrangler dev --port 8787   # in another terminal
#   bash scripts/smoke-local.sh
set -euo pipefail
B="${BASE:-http://localhost:8787}"
RUN="$(date +%s)"
JAR="$(mktemp -d)"
trap 'rm -rf "$JAR"' EXIT
fail() { echo "FAIL: $*" >&2; exit 1; }
expect() { [[ "$2" == "$3" ]] || fail "$1: expected $3, got $2"; echo "ok  $1 ($2)"; }

sign_in() { # email jarfile
  local code url
  code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$B/api/auth/sign-in/magic-link" \
    -H "origin: $B" -H 'content-type: application/json' -H "cf-connecting-ip: 192.0.2.$((RANDOM % 250))" \
    -d "{\"email\":\"$1\",\"callbackURL\":\"/docs\"}")
  expect "magic link requested for $1" "$code" 200
  url=$(curl -s "$B/api/_dev/outbox?email=$1" | sed -E 's/.*"url":"([^"]+)".*/\1/')
  [[ "$url" == http* ]] || fail "no link in outbox for $1"
  # The link opens a confirm page (no sign-in yet); its button posts the token.
  code=$(curl -s -o /dev/null -w '%{http_code}' -c "$2" "$url")
  expect "confirm page" "$code" 200
  grep -q 'session_token' "$2" && fail "opening the link alone signed in"
  code=$(curl -s -o /dev/null -w '%{http_code}' -c "$2" -X POST "$B/api/sign-in/confirm" -H "origin: $B" \
    -H "cf-connecting-ip: 192.0.2.$((RANDOM % 250))" --data "${url#*\?}")
  expect "confirm pressed (redirect)" "$code" 302
  grep -q 'session_token' "$2" || fail "no session cookie for $1"
  grep -q '#HttpOnly_' "$2" || fail "session cookie is not HttpOnly"
  echo "ok  session cookie set (HttpOnly)"
}

post_event() { # jar body [origin]
  curl -s -o /dev/null -w '%{http_code}' -b "$1" -X POST "$B/api/events" -H "origin: ${3:-$B}" -H 'content-type: application/json' -d "$2"
}

expect "health" "$(curl -s "$B/api/auth/ok")" '{"ok":true}'

MEMBER="member-$RUN@example.com"
sign_in "$MEMBER" "$JAR/member"
curl -s -b "$JAR/member" "$B/api/auth/get-session" | grep -q "\"email\":\"$MEMBER\"" || fail "get-session did not return $MEMBER"
echo "ok  get-session returns the member"

expect "event without session" "$(curl -s -o /dev/null -w '%{http_code}' -X POST "$B/api/events" -H "origin: $B" -H 'content-type: application/json' -d '{"type":"star_prompt_shown"}')" 401
expect "event from another origin" "$(post_event "$JAR/member" '{"type":"star_prompt_shown"}' https://evil.example)" 403
expect "event with unknown type" "$(post_event "$JAR/member" '{"type":"sign_in"}')" 400
expect "copy event with bad slug" "$(post_event "$JAR/member" '{"type":"copy_code","item":"../etc","kind":"source"}')" 400
expect "oversized event" "$(post_event "$JAR/member" "{\"type\":\"copy_code\",\"item\":\"$(printf 'a%.0s' {1..1500})\",\"kind\":\"source\"}")" 413
expect "valid copy event" "$(post_event "$JAR/member" '{"type":"copy_code","item":"dot-ripple","kind":"source"}')" 204

expect "admin overview as member" "$(curl -s -o /dev/null -w '%{http_code}' -b "$JAR/member" "$B/api/admin/overview")" 403
expect "Better Auth list-users as member" "$(curl -s -o /dev/null -w '%{http_code}' -b "$JAR/member" "$B/api/auth/admin/list-users")" 403

# The first ADMIN_EMAILS address (.dev.vars) gets the admin role on sign-in.
ADMIN=$(grep -E '^ADMIN_EMAILS=' .dev.vars | cut -d= -f2 | cut -d, -f1)
[[ -n "$ADMIN" ]] || fail "set ADMIN_EMAILS in .dev.vars"
sign_in "$ADMIN" "$JAR/admin"
curl -s -b "$JAR/admin" "$B/api/auth/get-session" | grep -q '"role":"admin"' || fail "$ADMIN is not admin"
echo "ok  $ADMIN has the admin role"
expect "admin overview as admin" "$(curl -s -o /dev/null -w '%{http_code}' -b "$JAR/admin" "$B/api/admin/overview")" 200
curl -s -b "$JAR/admin" "$B/api/admin/users?q=member-$RUN" | grep -q "\"copies\":1" || fail "users list does not show the member's copy"
echo "ok  users list shows the member with 1 copy"
expect "events CSV as admin" "$(curl -s -o /dev/null -w '%{content_type}' -b "$JAR/admin" "$B/api/admin/export?table=events")" "text/csv; charset=utf-8"
echo "all local checks passed"
