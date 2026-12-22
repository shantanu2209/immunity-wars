#!/usr/bin/env bash
# Builds the game for UAT (the web app with the AI tutor inside it; docs/LOOK_PLAN.md §49) and puts
# it on the server at uat.immunity-wars.flameofprometheus.com, behind the tutor's Google sign-in. Run
# on the development PC, from the repository root, AFTER the tutor itself is deployed with a release
# that answers /api/gate and /signin (tools/tutor/deploy/deploy.sh):
#
#   SERVER=deploy@<server address> bash tools/tutor/deploy/deploy-uat.sh
#
# The public app, the relay and the tutor's own page are not touched. The last three builds are kept.
set -euo pipefail
SERVER="${SERVER:?set SERVER=deploy@<server address>}"
SSH=ssh; SCP=scp
[ -x /c/Windows/System32/OpenSSH/ssh.exe ] && SSH=/c/Windows/System32/OpenSSH/ssh.exe && SCP=/c/Windows/System32/OpenSSH/scp.exe

VERSION="uat-$(date +%Y%m%d-%H%M%S)-$(git rev-parse --short HEAD)"
if [[ -n "$(git status --porcelain)" ]]; then VERSION="${VERSION}-dirty"; fi

echo "== the UAT build, ${VERSION}"
# A relay named for the audit must not leak in; and no version, so it sends no counts of play.
# With UAT_RELAY_URL set (a relay started with OTHER_BODIES=1, docs/LOOK_PLAN.md §84), the build
# talks to it and offers rooms for the full body; without it, the public relay and today's rooms.
unset VITE_RELAY_URL VITE_APP_VERSION VITE_COUNT_URL VITE_OTHER_BODY_ROOMS
RELAY_WANTED="wss://immunity-wars.flameofprometheus.com/relay"
if [[ -n "${UAT_RELAY_URL:-}" ]]; then
  RELAY_WANTED="$UAT_RELAY_URL"
  export VITE_RELAY_URL="$UAT_RELAY_URL" VITE_OTHER_BODY_ROOMS=1
fi
pnpm --filter @immunity-wars/app build:uat
DIST=packages/app/dist
MAIN="$(ls "$DIST"/assets/main-*.js)"
grep -q "/api/ask" "$MAIN" || { echo "REFUSED: the build has no tutor in it" >&2; exit 1; }
grep -q "$RELAY_WANTED" "$MAIN" || { echo "REFUSED: the build does not talk to ${RELAY_WANTED}" >&2; exit 1; }
[ ! -e "$DIST/sw.js" ] || { echo "REFUSED: the UAT build has a service worker" >&2; exit 1; }
pnpm -s start:check "$DIST" || { echo "REFUSED: the build does not start" >&2; exit 1; }

OUT="$(mktemp -d)"
tar -C "$DIST" -czf "$OUT/uat.tgz" .
"$SCP" -o BatchMode=yes -q "$OUT/uat.tgz" tools/tutor/deploy/uat-site.sh "$SERVER:/tmp/"
rm -rf "$OUT"

"$SSH" -o BatchMode=yes "$SERVER" "sudo VERSION='$VERSION' bash -s" <<'REMOTE'
set -euo pipefail
BASE=/opt/immunity-wars/uat
install -d -m 0755 -o root -g root "$BASE" "$BASE/releases"
DIR="$BASE/releases/$VERSION"
rm -rf "$DIR"; mkdir -p "$DIR"
tar -C "$DIR" -xzf /tmp/uat.tgz
chown -R root:root "$DIR"; chmod -R a+rX,go-w "$DIR"
ln -sfn "$DIR" "$BASE/current.new" && mv -Tf "$BASE/current.new" "$BASE/current"
install -m 0755 /tmp/uat-site.sh /usr/local/sbin/iw-uat-site
rm -f /tmp/uat.tgz /tmp/uat-site.sh
/usr/local/sbin/iw-uat-site
ls -1dt "$BASE"/releases/* | tail -n +4 | xargs -r rm -rf
echo "gate, signed out (want 302 to /signin): $(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' -H 'Host: uat.immunity-wars.flameofprometheus.com' http://127.0.0.1:8789/api/gate)"
REMOTE
echo "Deployed ${VERSION} to https://uat.immunity-wars.flameofprometheus.com"
