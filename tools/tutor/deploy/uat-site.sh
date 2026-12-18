#!/usr/bin/env bash
# Adds the UAT build of the game to the server (docs/LOOK_PLAN.md §49, ruled 15 December 2026): the
# web app with the AI tutor inside it, at an address of its own, behind the tutor's Google sign-in.
# Run ON THE SERVER, by deploy-uat.sh. Two things, each done once and left alone after:
#
#   1. The tutor service is told the address (UAT_ORIGIN in its settings), so a question or a
#      sign-in from the game's page is accepted, and restarted.
#   2. Caddy's file gets the address's block, IN PLACE, as caddy-site.sh adds the tutor's: the file
#      also serves other sites of ours, so it is copied, the block appended, the result required to
#      differ by added lines only and to validate, the old file kept under a dated name, and Caddy
#      reloaded, not restarted.
#
# What the block does: `/api/` and `/signin` go to the tutor service; every other request is let
# through only when the tutor says the cookie is a signed-in operator's (`forward_auth`, answered
# by `/api/gate`), and otherwise goes to `/signin`. Then the files are served from the build.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run it with sudo."; exit 1; }
NAME=uat.immunity-wars.flameofprometheus.com
SETTINGS=/etc/immunity-wars/tutor.env
CADDY=/etc/caddy/Caddyfile

# A settings file from before the move to flameofprometheus.com (18 December 2026) names the old
# address: it is corrected, not left beside the new one.
if ! grep -qx "UAT_ORIGIN=https://$NAME" "$SETTINGS"; then
  cp -p "$SETTINGS" "$SETTINGS.before-uat-$(date +%Y%m%d-%H%M%S)"
  sed -i '/^UAT_ORIGIN=/d' "$SETTINGS"
  printf 'UAT_ORIGIN=https://%s\n' "$NAME" >> "$SETTINGS"
  systemctl restart immunity-wars-tutor
  echo "The tutor now accepts the UAT game's page (UAT_ORIGIN=https://$NAME)."
fi

if grep -q "^$NAME {" "$CADDY"; then echo "The UAT site is already in Caddy's file."; exit 0; fi

NEW="$(mktemp /etc/caddy/Caddyfile.uat.XXXXXX)"
cp "$CADDY" "$NEW"
cat >> "$NEW" <<'BLOCK'

# The Immunity Wars, UAT build (docs/LOOK_PLAN.md §49, 15 December 2026): the web app with the AI
# tutor inside it, for our own demo machines, behind the tutor's Google sign-in for our own accounts.
# Not the public app, not linked from it, and not to be indexed. Its relay is the public one.
uat.immunity-wars.flameofprometheus.com {
	header {
		X-Robots-Tag "noindex, nofollow"
		X-Content-Type-Options nosniff
		X-Frame-Options DENY
		Referrer-Policy no-referrer
	}
	handle /api/* {
		reverse_proxy 127.0.0.1:8789 {
			flush_interval -1
		}
	}
	handle /signin {
		reverse_proxy 127.0.0.1:8789
	}
	# The school pilot's class service (its own thread, 15 December 2026), behind the same gate.
	handle /class* {
		forward_auth 127.0.0.1:8789 {
			uri /api/gate
		}
		reverse_proxy 127.0.0.1:8790
	}
	handle {
		forward_auth 127.0.0.1:8789 {
			uri /api/gate
		}
		header Cache-Control no-cache
		root * /opt/immunity-wars/uat/current
		try_files {path} /index.html
		file_server
	}
}
BLOCK

REMOVED="$(diff "$CADDY" "$NEW" | grep -c '^<' || true)"
ADDED="$(diff "$CADDY" "$NEW" | grep -c '^>' || true)"
if [ "$REMOVED" != 0 ]; then echo "Refused: the new file would remove $REMOVED lines."; rm -f "$NEW"; exit 1; fi
caddy validate --config "$NEW" --adapter caddyfile >/dev/null 2>&1 || { echo "Refused: the new file does not validate."; caddy validate --config "$NEW" --adapter caddyfile; rm -f "$NEW"; exit 1; }
cp -p "$CADDY" "$CADDY.before-uat-$(date +%Y%m%d-%H%M%S)"
chmod --reference="$CADDY" "$NEW"
chown --reference="$CADDY" "$NEW"
mv "$NEW" "$CADDY"
systemctl reload caddy
echo "Added the UAT site: $ADDED lines, none removed. Caddy reloaded."
