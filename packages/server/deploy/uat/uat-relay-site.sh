#!/usr/bin/env bash
# Hands /relay on the UAT address to the UAT relay (docs/LOOK_PLAN.md section 85). Run ON THE
# SERVER, by deploy-uat-relay.sh; a second run finds the lines and stops.
#
# The lines go inside the UAT address's block, which tools/tutor/deploy/uat-site.sh wrote, behind
# the same sign-in as the rest of UAT: a WebSocket from the UAT page carries its cookie. Caddy's
# file also serves other sites of ours, so it is edited IN PLACE: copied, the lines put in, the
# result required to differ by added lines only and to validate, the old file kept under a dated
# name, and Caddy reloaded, not restarted.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run it with sudo."; exit 1; }
NAME=uat.immunity-wars.flameofprometheus.com
CADDY=/etc/caddy/Caddyfile

grep -q "^$NAME {" "$CADDY" || { echo "Refused: the UAT address is not in Caddy's file yet (run deploy-uat.sh)."; exit 1; }
if sed -n "/^$NAME {/,/^}/p" "$CADDY" | grep -q "reverse_proxy 127.0.0.1:8791"; then
  echo "The UAT relay is already in the UAT block."; exit 0
fi

NEW="$(mktemp /etc/caddy/Caddyfile.uatrelay.XXXXXX)"
# Put the lines right after the block's opening line, so they come before its catch-all handle.
awk -v name="$NAME {" '
  { print }
  $0 == name {
    print "\t# The UAT relay (docs/LOOK_PLAN.md section 85, 22 December 2026): rooms for the full body,"
    print "\t# behind the same sign-in. The public relay is on the public address, untouched."
    print "\thandle /relay {"
    print "\t\tforward_auth 127.0.0.1:8789 {"
    print "\t\t\turi /api/gate"
    print "\t\t}"
    print "\t\treverse_proxy 127.0.0.1:8791"
    print "\t}"
  }
' "$CADDY" > "$NEW"

REMOVED="$(diff "$CADDY" "$NEW" | grep -c '^<' || true)"
ADDED="$(diff "$CADDY" "$NEW" | grep -c '^>' || true)"
if [ "$REMOVED" != 0 ] || [ "$ADDED" != 8 ]; then echo "Refused: the new file would remove $REMOVED lines and add $ADDED (want 0 and 8)."; rm -f "$NEW"; exit 1; fi
caddy validate --config "$NEW" --adapter caddyfile >/dev/null 2>&1 || { echo "Refused: the new file does not validate."; caddy validate --config "$NEW" --adapter caddyfile; rm -f "$NEW"; exit 1; }
cp -p "$CADDY" "$CADDY.before-uat-relay-$(date +%Y%m%d-%H%M%S)"
chmod --reference="$CADDY" "$NEW"
chown --reference="$CADDY" "$NEW"
mv "$NEW" "$CADDY"
systemctl reload caddy
echo "Added the UAT relay to the UAT block: $ADDED lines, none removed. Caddy reloaded."
