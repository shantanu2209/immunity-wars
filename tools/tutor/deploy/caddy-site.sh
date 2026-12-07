#!/usr/bin/env bash
# Adds the tutor's own site to Caddy's file ON THE SERVER, in place: the file also serves other
# sites of ours, which this repository does not write, so it is never rewritten from here. It is
# copied, the block appended, the result required to differ by added lines only and to validate,
# the old file kept under a dated name, and Caddy reloaded, not restarted. Run again, it does
# nothing if the block is there.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run it with sudo."; exit 1; }
CADDY=/etc/caddy/Caddyfile
NAME=tutor.immunity-wars.kartikchaudhary.com
if grep -q "^$NAME {" "$CADDY"; then echo "The tutor's site is already in Caddy's file."; exit 0; fi

NEW="$(mktemp /etc/caddy/Caddyfile.tutor.XXXXXX)"
cp "$CADDY" "$NEW"
cat >> "$NEW" <<'BLOCK'

# The Immunity Wars AI tutor (docs/LOOK_PLAN.md §47, 7 December 2026): a page and a small service for
# our own demo machines, behind a Google sign-in for our own accounts. Not the app, not linked from it,
# and not to be indexed. The global log filter at the top of this file strips visitors' addresses and
# headers from every log Caddy writes; the service itself logs no question and no answer.
tutor.immunity-wars.kartikchaudhary.com {
	header {
		X-Robots-Tag "noindex, nofollow"
		X-Content-Type-Options nosniff
		X-Frame-Options DENY
		Referrer-Policy no-referrer
	}
	reverse_proxy 127.0.0.1:8789 {
		flush_interval -1
	}
}
BLOCK

REMOVED="$(diff "$CADDY" "$NEW" | grep -c '^<' || true)"
ADDED="$(diff "$CADDY" "$NEW" | grep -c '^>' || true)"
if [ "$REMOVED" != 0 ]; then echo "Refused: the new file would remove $REMOVED lines."; rm -f "$NEW"; exit 1; fi
caddy validate --config "$NEW" --adapter caddyfile >/dev/null 2>&1 || { echo "Refused: the new file does not validate."; caddy validate --config "$NEW" --adapter caddyfile; rm -f "$NEW"; exit 1; }
cp -p "$CADDY" "$CADDY.before-tutor-$(date +%Y%m%d-%H%M%S)"
chmod --reference="$CADDY" "$NEW"
chown --reference="$CADDY" "$NEW"
mv "$NEW" "$CADDY"
systemctl reload caddy
echo "Added the tutor's site: $ADDED lines, none removed. Caddy reloaded."
