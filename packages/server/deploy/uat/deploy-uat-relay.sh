#!/usr/bin/env bash
# PUTS THE UAT RELAY ON THE SERVER (docs/LOOK_PLAN.md section 85, ruled 22 December 2026). Run on
# the development PC, from the repository root, after deploy-uat.sh has put the UAT address in
# Caddy's file at least once:
#
#   SERVER=deploy@<server address> bash packages/server/deploy/uat/deploy-uat-relay.sh
#
# Then build UAT against it:
#
#   SERVER=deploy@<server address> UAT_RELAY_URL=wss://uat.immunity-wars.flameofprometheus.com/relay \
#     bash tools/tutor/deploy/deploy-uat.sh
#
# The same relay as the public one, its own service (immunity-wars-relay-uat, port 8791), started
# with OTHER_BODIES=1. THE PUBLIC RELAY IS NOT TOUCHED: not its files, its service or its port.
# Restarted only if nobody is connected to it; FORCE=1 restarts anyway. The last three kept.
set -euo pipefail
SERVER="${SERVER:?set SERVER=deploy@<server address>}"
SSH=ssh; SCP=scp
[ -x /c/Windows/System32/OpenSSH/ssh.exe ] && SSH=/c/Windows/System32/OpenSSH/ssh.exe && SCP=/c/Windows/System32/OpenSSH/scp.exe

echo "== tests, including the bundle as production runs it"
pnpm --filter @immunity-wars/server test
echo "== the bundle"
pnpm --filter @immunity-wars/server bundle
VERSION="$(date +%Y%m%d-%H%M%S)-$(git rev-parse --short HEAD)"
if [[ -n "$(git status --porcelain)" ]]; then VERSION="${VERSION}-dirty"; fi
DIST=packages/server/dist
HERE=packages/server/deploy/uat

"$SCP" -o BatchMode=yes -q "$DIST/relay.mjs" "$DIST/relay.mjs.map" \
  "$HERE/immunity-wars-relay-uat.service" "$HERE/uat-relay-site.sh" "$SERVER:/tmp/"
"$SSH" -o BatchMode=yes "$SERVER" "sudo VERSION='$VERSION' FORCE='${FORCE:-0}' bash -s" <<'REMOTE'
set -euo pipefail
# The port must be free, or this relay's.
if ss -Hltn '( sport = :8791 )' | grep -q . && ! systemctl is-active --quiet immunity-wars-relay-uat; then
  echo "REFUSED: something else listens on 8791." >&2; exit 1
fi
BASE=/opt/immunity-wars/relay-uat
install -d -m 0755 -o root -g root "$BASE"
install -d -m 0755 "$BASE/$VERSION"
install -m 0644 /tmp/relay.mjs /tmp/relay.mjs.map "$BASE/$VERSION/"
ln -sfn "$BASE/$VERSION" "$BASE/current.new" && mv -Tf "$BASE/current.new" "$BASE/current"
install -m 0644 /tmp/immunity-wars-relay-uat.service /etc/systemd/system/immunity-wars-relay-uat.service
install -m 0755 /tmp/uat-relay-site.sh /usr/local/sbin/iw-uat-relay-site
rm -f /tmp/relay.mjs /tmp/relay.mjs.map /tmp/immunity-wars-relay-uat.service /tmp/uat-relay-site.sh
systemctl daemon-reload
systemctl enable --quiet immunity-wars-relay-uat
CONNECTED="$(ss -Htn state established '( sport = :8791 )' | wc -l)"
if [ "$CONNECTED" != 0 ] && [ "$FORCE" != 1 ]; then
  echo "NOT restarted: $CONNECTED connection(s) open. The new version runs at the next restart."
else
  systemctl restart immunity-wars-relay-uat
fi
cd "$BASE" && ls -1d 20*/ | sort | head -n -3 | xargs -r rm -rf
/usr/local/sbin/iw-uat-relay-site
STATUS=000
for _ in $(seq 1 30); do
  STATUS="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8791/relay || true)"
  [ "$STATUS" = 426 ] && break
  sleep 1
done
echo "the UAT relay itself (want 426): $STATUS"
[ "$STATUS" = 426 ] || exit 1
echo "the public relay, untouched (want active): $(systemctl is-active immunity-wars-relay)"
echo "memory free: $(free -m | awk '/^Mem:/ {print $7 " MB available"}')"
REMOTE
N=uat.immunity-wars.flameofprometheus.com
echo "the UAT relay from here, signed out (want 302 to the sign-in): $(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "https://$N/relay" || echo unreachable)"
echo "the public relay from here (want 426): $(curl -s -o /dev/null -w '%{http_code}' https://immunity-wars.flameofprometheus.com/relay || echo unreachable)"
echo "Deployed the UAT relay ${VERSION}"
