#!/usr/bin/env bash
# Builds the tutor and puts it on the server as a new release, then restarts its service.
#
#   SERVER=deploy@<server address> bash tools/tutor/deploy/deploy.sh
#
# The first time, the server needs install.sh (its user, folders and settings) and its key
# (set-key.sh, typed by its holder); caddy-site.sh adds its address to Caddy. Nothing of the
# game, the relay or the app is touched. The last three releases are kept.
set -euo pipefail
SERVER="${SERVER:?set SERVER=deploy@<server address>}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
SSH=ssh; SCP=scp
[ -x /c/Windows/System32/OpenSSH/ssh.exe ] && SSH=/c/Windows/System32/OpenSSH/ssh.exe && SCP=/c/Windows/System32/OpenSSH/scp.exe

cd "$HERE"
npx tsx build.ts
RELEASE="$(node -e "console.log(JSON.parse(require('fs').readFileSync('dist/knowledge.json','utf8')).release)")"
OUT="$HERE/.deploy"
rm -rf "$OUT"; mkdir -p "$OUT"
tar -C dist -czf "$OUT/tutor.tgz" .
cp deploy/immunity-wars-tutor.service deploy/caddy-site.sh deploy/set-model.sh "$OUT/"
"$SCP" -o BatchMode=yes -q "$OUT/tutor.tgz" "$OUT/immunity-wars-tutor.service" "$OUT/caddy-site.sh" "$OUT/set-model.sh" "$SERVER:/tmp/"
rm -rf "$OUT"

"$SSH" -o BatchMode=yes "$SERVER" "sudo RELEASE='$RELEASE' bash -s" <<'REMOTE'
set -euo pipefail
BASE=/opt/immunity-wars/tutor
DIR="$BASE/releases/$RELEASE"
rm -rf "$DIR"; mkdir -p "$DIR"
tar -C "$DIR" -xzf /tmp/tutor.tgz
chown -R root:root "$DIR"; chmod -R a+rX,go-w "$DIR"
ln -sfn "$DIR" "$BASE/current.new" && mv -Tf "$BASE/current.new" "$BASE/current"
install -m 0644 /tmp/immunity-wars-tutor.service /etc/systemd/system/immunity-wars-tutor.service
install -m 0755 /tmp/caddy-site.sh /usr/local/sbin/iw-tutor-caddy-site
install -m 0755 /tmp/set-model.sh /usr/local/sbin/iw-tutor-model
rm -f /tmp/tutor.tgz /tmp/immunity-wars-tutor.service /tmp/caddy-site.sh /tmp/set-model.sh
systemctl daemon-reload
systemctl enable --quiet immunity-wars-tutor
systemctl restart immunity-wars-tutor
for i in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fsS http://127.0.0.1:8789/api/health >/dev/null 2>&1; then break; fi
  sleep 1
done
echo "health: $(curl -fsS http://127.0.0.1:8789/api/health)"
ls -1dt "$BASE"/releases/* | tail -n +4 | xargs -r rm -rf
REMOTE
echo "Deployed $RELEASE."
