#!/usr/bin/env bash
# Stores OAuth client credentials as Worker secrets (each `secret put` deploys a new version), so the provider shows up in the sign-in dialog
# (GET /api/auth/providers lists a provider once both its id and secret exist).
#
#   GITHUB_CLIENT_ID=… GITHUB_CLIENT_SECRET=… bash scripts/set-oauth.sh
#   GOOGLE_CLIENT_ID=… GOOGLE_CLIENT_SECRET=… bash scripts/set-oauth.sh
#   (both pairs at once works too)
#
# Values are piped to `wrangler secret put`, never echoed or written to disk.
set -euo pipefail
cd "$(dirname "$0")/.."
export WRANGLER_HIDE_BANNER=true

set_pair() { # provider ID_VAR SECRET_VAR
  local id="${!2:-}" secret="${!3:-}"
  if [[ -z "$id" && -z "$secret" ]]; then return 1; fi
  if [[ -z "$id" || -z "$secret" ]]; then
    echo "error: set both $2 and $3 for $1" >&2
    exit 1
  fi
  printf '%s' "$id" | npx wrangler secret put "$2" >/dev/null
  printf '%s' "$secret" | npx wrangler secret put "$3" >/dev/null
  echo "saved $1 credentials"
}

done_any=0
set_pair GitHub GITHUB_CLIENT_ID GITHUB_CLIENT_SECRET && done_any=1
set_pair Google GOOGLE_CLIENT_ID GOOGLE_CLIENT_SECRET && done_any=1
if [[ $done_any -eq 0 ]]; then
  echo "nothing to do: set GITHUB_CLIENT_ID/GITHUB_CLIENT_SECRET and/or GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET" >&2
  exit 1
fi

# Secrets apply to the deployed version at once; this check confirms the provider is live.
SITE="${SITE:-https://someuiux.ventrarocket.vn}"
echo "live providers: $(curl -s "$SITE/api/auth/providers")"
