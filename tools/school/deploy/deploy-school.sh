#!/usr/bin/env bash
# Puts the school pilot on the server (docs/LOOK_PLAN.md §50): the class service, and the student
# build at class.immunity-wars.flameofprometheus.com. Run on the development PC, from the repository
# root, with the UAT build deployed too (tools/tutor/deploy/deploy-uat.sh), since the teacher's side
# is the UAT build and its address hands /class to this service:
#
#   SERVER=deploy@<server address> bash tools/school/deploy/deploy-school.sh
#
# The DNS record for class.immunity-wars.flameofprometheus.com must point at the server first, or
# Caddy cannot obtain its certificate. The public app and the relay are not touched. The service is
# restarted, which ends nothing but open classes' memory: run it when no class is open.
set -euo pipefail
SERVER="${SERVER:?set SERVER=deploy@<server address>}"
SSH=ssh; SCP=scp
[ -x /c/Windows/System32/OpenSSH/ssh.exe ] && SSH=/c/Windows/System32/OpenSSH/ssh.exe && SCP=/c/Windows/System32/OpenSSH/scp.exe

VERSION="school-$(date +%Y%m%d-%H%M%S)-$(git rev-parse --short HEAD)"
if [[ -n "$(git status --porcelain)" ]]; then VERSION="${VERSION}-dirty"; fi

echo "== the class service, ${VERSION}"
pnpm --filter @immunity-wars/server test -- src/classes.test.ts
pnpm --filter @immunity-wars/server bundle:classes
CLASSES=packages/server/dist/classes.mjs

echo "== the student build, ${VERSION}"
unset VITE_RELAY_URL VITE_APP_VERSION VITE_COUNT_URL VITE_CLASS_URL
pnpm --filter @immunity-wars/app build:school
DIST=packages/app/dist
MAIN="$(ls "$DIST"/assets/main-*.js)"
grep -q "/class" "$MAIN" || { echo "REFUSED: the build has no class in it" >&2; exit 1; }
! grep -q "/api/ask" "$MAIN" || { echo "REFUSED: the student build has the tutor in it" >&2; exit 1; }
[ ! -e "$DIST/sw.js" ] || { echo "REFUSED: the student build has a service worker" >&2; exit 1; }
pnpm -s start:check "$DIST" || { echo "REFUSED: the build does not start" >&2; exit 1; }

OUT="$(mktemp -d)"
tar -C "$DIST" -czf "$OUT/school.tgz" .
cp "$CLASSES" "$OUT/classes.mjs"
"$SCP" -o BatchMode=yes -q "$OUT/school.tgz" "$OUT/classes.mjs" \
  tools/school/deploy/school-site.sh tools/school/deploy/immunity-wars-classes.service "$SERVER:/tmp/"
rm -rf "$OUT"

"$SSH" -o BatchMode=yes "$SERVER" "sudo VERSION='$VERSION' bash -s" <<'REMOTE'
set -euo pipefail
# The class service.
CBASE=/opt/immunity-wars/classes
install -d -m 0755 -o root -g root "$CBASE" "$CBASE/releases"
CDIR="$CBASE/releases/$VERSION"
rm -rf "$CDIR"; mkdir -p "$CDIR"
install -m 0644 /tmp/classes.mjs "$CDIR/classes.mjs"
ln -sfn "$CDIR" "$CBASE/current.new" && mv -Tf "$CBASE/current.new" "$CBASE/current"
install -m 0644 /tmp/immunity-wars-classes.service /etc/systemd/system/immunity-wars-classes.service
systemctl daemon-reload
systemctl enable --quiet immunity-wars-classes
systemctl restart immunity-wars-classes
ls -1dt "$CBASE"/releases/* | tail -n +4 | xargs -r rm -rf
# The student build.
BASE=/opt/immunity-wars/school
install -d -m 0755 -o root -g root "$BASE" "$BASE/releases"
DIR="$BASE/releases/$VERSION"
rm -rf "$DIR"; mkdir -p "$DIR"
tar -C "$DIR" -xzf /tmp/school.tgz
chown -R root:root "$DIR"; chmod -R a+rX,go-w "$DIR"
ln -sfn "$DIR" "$BASE/current.new" && mv -Tf "$BASE/current.new" "$BASE/current"
install -m 0755 /tmp/school-site.sh /usr/local/sbin/iw-school-site
rm -f /tmp/school.tgz /tmp/classes.mjs /tmp/school-site.sh /tmp/immunity-wars-classes.service
/usr/local/sbin/iw-school-site
ls -1dt "$BASE"/releases/* | tail -n +4 | xargs -r rm -rf
sleep 1
echo "class service (want 404 for no such class): $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8790/class/AAAAAA)"
REMOTE
# Asked from here and not from the server: on 15 December the same request made on the server, to
# its own address, got no answer at all ("000"), while from the PC it got the 404.
N=class.immunity-wars.flameofprometheus.com
echo "the open address answers (want 200): $(curl -s -o /dev/null -w '%{http_code}' "https://$N/" || echo unreachable)"
echo "opening a class from the open address (want 404): $(curl -s -o /dev/null -w '%{http_code}' -X POST "https://$N/class" || echo unreachable)"
echo "Deployed ${VERSION}: https://class.immunity-wars.flameofprometheus.com, and /class on the UAT address"
