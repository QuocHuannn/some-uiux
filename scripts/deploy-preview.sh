#!/usr/bin/env bash
# Builds the static docs site with the whole registry (/r/<item>.json for every item) and publishes it to a server
# that serves a directory with Docker Compose (e.g. Caddy). Run from the repo root: scripts/deploy-preview.sh
# SKIP_BUILD=1 publishes the existing .next-export (e.g. after a failed upload).
# DEPLOY_SRC=<dir> builds and publishes another checkout of this repo instead, e.g. a clean worktree of a release
# commit (git worktree add --detach <dir> <tag>; pnpm install there), so uncommitted work never reaches the site.
# Settings are still read from this checkout's .env.deploy.local.
#
# Settings come from the environment, or from .env.deploy.local at the repo root (gitignored), with no defaults:
#   PREVIEW_HOST         ssh host of the server
#   PREVIEW_APP_DIR      directory on the server holding docker-compose.yml and the live site/ folder
#   DEPLOY_RELEASE_REPO  GitHub repo (owner/name) whose temporary prerelease carries the archive to the server
#   SITE_URL             public origin of the site (default https://someuiux.ventrarocket.vn)
#   NEXT_PUBLIC_AUTH_URL sign-in endpoint for copying code on the site (default /api/auth; set it empty to build
#                        without the sign-in gate, as forks do)
set -euo pipefail

cd "$(dirname "$0")/.."
if [ -f .env.deploy.local ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env.deploy.local
  set +a
fi
: "${PREVIEW_HOST:?set PREVIEW_HOST (see the top of this script)}"
: "${PREVIEW_APP_DIR:?set PREVIEW_APP_DIR (see the top of this script)}"
: "${DEPLOY_RELEASE_REPO:?set DEPLOY_RELEASE_REPO (see the top of this script)}"
if [ -n "${DEPLOY_SRC:-}" ]; then
  cd "$DEPLOY_SRC"
  test -f scripts/deploy-preview.sh && test -d node_modules
fi
HOST="$PREVIEW_HOST"
APP="$PREVIEW_APP_DIR"
REPO="$DEPLOY_RELEASE_REPO"
URL="${SITE_URL:-https://someuiux.ventrarocket.vn}"
# The sign-in gate is on by default; NEXT_PUBLIC_AUTH_URL= (empty) builds without it.
export NEXT_PUBLIC_AUTH_URL="${NEXT_PUBLIC_AUTH_URL-/api/auth}"
# With output: "export" and a custom distDir, Next 16 writes the static site into the distDir itself.
OUT=.next-export
if [ "${SKIP_BUILD:-}" != 1 ]; then
  node scripts/gen-index.mjs
  node scripts/gen-css.mjs
  node scripts/gen-motion-tags.mjs
  node scripts/gen-style-tags.mjs
  node scripts/gen-grounds.mjs
  node scripts/gen-kits.mjs
  rm -rf "$OUT"
  # The pages ask for /thumbs/* with ?v=<this deploy>: Cloudflare keeps those files (and their 404s) for weeks, and
  # every deploy re-takes the pictures under the same names.
  THUMBS_V="$(date +%s)"
  STATIC_EXPORT=1 NEXT_PUBLIC_SITE_URL="$URL" NEXT_PUBLIC_THUMBS_V="$THUMBS_V" pnpm exec next build
  # Gallery pictures (about 1,000 JPEGs and their 720px WebPs) and the looping clips of the items that move (WebM +
  # MP4, needs ffmpeg): tiles show them instead of loading every live preview.
  command -v ffmpeg >/dev/null || { echo "ffmpeg is needed for the gallery clips (brew install ffmpeg)" >&2; exit 1; }
  # Pictures a checkout had for `pnpm dev` (public/thumbs) came along with public/: only this build's are published.
  rm -rf "$OUT/thumbs"
  node scripts/gen-thumbs.mjs "$OUT" --clips
fi

# /r serves the registry JSON of every item, built fresh from registry.json with its dependency URLs pointed at this
# site, so `npx shadcn add $URL/r/<item>.json` installs any item with its dependencies.
rm -rf "$OUT/r"
REG="$(mktemp -d)"
# Without the style kits that are not signed yet.
node scripts/gen-kits.mjs --published | sed "s#https://someuiux.ventrarocket.vn/r/#$URL/r/#g" > "$REG/registry.json"
pnpm exec shadcn build "$REG/registry.json" -o "$OUT/r" >/dev/null
test "$(find "$OUT/r" -name '*.json' | wc -l)" -ge "$(node -p 'require(process.argv[1]).items.length' "$REG/registry.json")"
rm -rf "$REG"
test -f "$OUT/index.html" && test -f "$OUT/docs/gallery.html" && test -f "$OUT/search-index.json" && test -f "$OUT/thumbs/frames.json"
test -f "$OUT/llms.txt" && test -f "$OUT/docs/md/button.md" && test -f "$OUT/docs/md/button.prompt.md" && test -f "$OUT/r/button.json"
# Every picture has its WebP, every clip listed in frames.json has its four files, and the clips stay within budget.
node -e '
const fs = require("fs"), path = require("path");
const T = path.join(process.argv[1], "thumbs");
const frames = JSON.parse(fs.readFileSync(path.join(T, "frames.json"), "utf8"));
const grounds = JSON.parse(fs.readFileSync("content/grounds.json", "utf8"));
const bad = [];
let bytes = 0, clips = 0, biggest = 0;
for (const slug of Object.keys(frames)) {
  const files = fs.existsSync(path.join(T, slug)) ? fs.readdirSync(path.join(T, slug)) : [];
  for (const f of files.filter((f) => /^\d+-(light|dark)\.jpg$/.test(f))) if (!files.includes(f.replace(/\.jpg$/, "-sm.webp"))) bad.push(`${slug}/${f}: no -sm.webp`);
  // An item its ground lists as cut out needs the cut-out pictures: the tiles ask for nothing else.
  const first = files.find((f) => /^\d+-light\.jpg$/.test(f))?.split("-")[0];
  for (const t of ["light", "dark"]) if (grounds[slug]?.[t[0]][2] === "c") for (const end of ["cut", "cut-sm"]) if (!files.includes(`${first}-${t}-${end}.webp`)) bad.push(`${slug}: no ${first}-${t}-${end}.webp (if it fills its page now: node scripts/gen-grounds.mjs --only ${slug})`);
  if (frames[slug][4] !== 1) continue;
  clips++;
  const n = files.find((f) => /^\d+-light\.jpg$/.test(f))?.split("-")[0];
  for (const t of ["light", "dark"]) for (const x of ["webm", "mp4"]) {
    const f = path.join(T, slug, `${n}-${t}.${x}`);
    if (!fs.existsSync(f)) { bad.push(`${slug}: no ${n}-${t}.${x}`); continue; }
    const size = fs.statSync(f).size;
    bytes += size;
    biggest = Math.max(biggest, size);
  }
}
console.log(`clips: ${clips} items, ${(bytes / 1048576).toFixed(1)} MB, largest file ${(biggest / 1024).toFixed(0)} KB`);
if (bytes > 40 * 1048576) bad.push(`clips take ${(bytes / 1048576).toFixed(1)} MB (budget 40)`);
if (bad.length) { console.error(bad.slice(0, 20).join("\n")); process.exit(1); }
' "$OUT"

# Ship one archive: the export is about 1.7 GB in 11,000 files (nearly all change every build), about 55 MB as
# tar.zst. Uploads from the laptop through the ssh tunnel run at 3-50 KB/s (a per-file rsync took 20-60 min, stalled,
# and macOS's rsync could hang after "poll: timeout"), while the server downloads at tens of MB/s. So the archive goes
# up as an asset of a temporary prerelease on DEPLOY_RELEASE_REPO, the server fetches it through a short-lived
# signed URL (the GitHub token never leaves the laptop), and the release is deleted on exit.
ARCHIVE="$(mktemp -d)/site.tar.zst"
COPYFILE_DISABLE=1 tar --no-mac-metadata --no-xattrs -C "$OUT" -cf - . | zstd -q -T0 -10 > "$ARCHIVE"
echo "archive: $(du -h "$ARCHIVE" | cut -f1)"
TAG="deploy-tmp-$(date +%s)"
trap 'gh release delete "$TAG" --repo "$REPO" --yes --cleanup-tag >/dev/null 2>&1 || true; rm -rf "$(dirname "$ARCHIVE")"' EXIT
gh release create "$TAG" "$ARCHIVE" --repo "$REPO" --prerelease --title "$TAG" --notes "Temporary deploy archive; deleted by scripts/deploy-preview.sh." >/dev/null
ASSET=$(gh api "repos/$REPO/releases/tags/$TAG" --jq '.assets[0].id')
SIGNED=$(curl -sfI -H "Authorization: Bearer $(gh auth token)" -H "Accept: application/octet-stream" \
  "https://api.github.com/repos/$REPO/releases/assets/$ASSET" | awk 'tolower($1) == "location:" { print $2 }' | tr -d '\r')
test -n "$SIGNED"
printf '%s\n' "$SIGNED" | ssh "$HOST" "read -r u; cd $APP && curl -sfL --retry 3 \"\$u\" -o site.tar.zst"
# Unpack beside the live site, never into it: a half-written tree left new pages pointing at chunks that had not
# arrived yet (blank previews). The archive is checked whole before anything is unpacked.
ssh "$HOST" "set -e; cd $APP; zstd -tq site.tar.zst; rm -rf site-next; mkdir site-next; zstd -dcq site.tar.zst | tar -C site-next -xf -; rm site.tar.zst"
# Swap in one step. Caddy's bind mount holds the old directory, so the container is recreated onto the new one.
# If caddy does not come back, the old site is put back and caddy restarted on it; the new one stays in site-failed.
ssh "$HOST" "set -e; cd $APP; test -f site-next/docs/gallery.html; rm -rf site-prev site-failed; mv site site-prev; mv site-next site
if ! docker compose up -d --force-recreate --remove-orphans; then
  mv site site-failed; mv site-prev site; docker compose up -d --force-recreate --remove-orphans; echo 'caddy failed on the new site: rolled back' >&2; exit 1
fi
rm -rf site-prev"

CLIP=$(node -e 'const f=require(process.argv[1]);const s=Object.keys(f).find((k)=>f[k][4]===1);if(s)console.log(`/thumbs/${s}/`+require("fs").readdirSync(require("path").join(process.argv[1],"..",s)).find((x)=>/-light\.mp4$/.test(x)))' "$PWD/$OUT/thumbs/frames.json")
for path in / /docs/gallery /preview/button/0 /r/button.json /search-index.json /thumbs/frames.json /llms.txt /docs/md/button.md /thumbs/button/0-light-sm.webp${THUMBS_V:+?v=$THUMBS_V} ${CLIP:+"$CLIP${THUMBS_V:+?v=$THUMBS_V}"}; do
  printf '%s %s\n' "$(curl -s -o /dev/null -w '%{http_code}' "$URL$path")" "$path"
done
