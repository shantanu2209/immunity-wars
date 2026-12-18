#!/usr/bin/env bash
# Adds the school pilot's open class address to Caddy (docs/LOOK_PLAN.md §50, ruled 15 December
# 2026: "Open it to any phone with a code"). Run ON THE SERVER, by deploy-school.sh, once; a second
# run finds the block and stops.
#
# What the address serves, with no sign-in: the student build of the game (`vite build --mode
# school`: no tutor, no class opening), and of the class service only what a student's phone needs:
# GET and POST on /class/<code>, to read a class and to send one event. Opening a class (POST /class)
# and ending one (DELETE) are not reachable here: they are the teacher's, on the UAT address, behind
# the Google sign-in.
#
# Caddy's file also serves other sites of ours, so it is edited IN PLACE, as uat-site.sh does: copied,
# the block appended, the result required to differ by added lines only and to validate, the old file
# kept under a dated name, and Caddy reloaded, not restarted.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run it with sudo."; exit 1; }
NAME=class.immunity-wars.flameofprometheus.com
CADDY=/etc/caddy/Caddyfile

if grep -q "^$NAME {" "$CADDY"; then echo "The class address is already in Caddy's file."; exit 0; fi

NEW="$(mktemp /etc/caddy/Caddyfile.school.XXXXXX)"
cp "$CADDY" "$NEW"
cat >> "$NEW" <<'BLOCK'

# The Immunity Wars school pilot, the students' address (docs/LOOK_PLAN.md §50, 15 December 2026):
# the game without the tutor, open to any phone, and of the class service only reading a class and
# sending one event to it. Opening and ending a class are on the UAT address, behind the sign-in.
class.immunity-wars.flameofprometheus.com {
	header {
		X-Robots-Tag "noindex, nofollow"
		X-Content-Type-Options nosniff
		X-Frame-Options DENY
		Referrer-Policy no-referrer
	}
	@student {
		path_regexp ^/class/[ACDEFGHJKMNPQRTUVWXY34679]{6}$
		method GET POST
	}
	handle @student {
		reverse_proxy 127.0.0.1:8790
	}
	handle /class* {
		respond 404
	}
	handle {
		header Cache-Control no-cache
		root * /opt/immunity-wars/school/current
		try_files {path} /index.html
		file_server
	}
}
BLOCK

REMOVED="$(diff "$CADDY" "$NEW" | grep -c '^<' || true)"
ADDED="$(diff "$CADDY" "$NEW" | grep -c '^>' || true)"
if [ "$REMOVED" != 0 ]; then echo "Refused: the new file would remove $REMOVED lines."; rm -f "$NEW"; exit 1; fi
caddy validate --config "$NEW" --adapter caddyfile >/dev/null 2>&1 || { echo "Refused: the new file does not validate."; caddy validate --config "$NEW" --adapter caddyfile; rm -f "$NEW"; exit 1; }
cp -p "$CADDY" "$CADDY.before-school-$(date +%Y%m%d-%H%M%S)"
chmod --reference="$CADDY" "$NEW"
chown --reference="$CADDY" "$NEW"
mv "$NEW" "$CADDY"
systemctl reload caddy
echo "Added the class address: $ADDED lines, none removed. Caddy reloaded."
