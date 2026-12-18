#!/usr/bin/env bash
# The move to flameofprometheus.com (docs/LOOK_PLAN.md §61, ruled 18 December 2026), ON THE LIVE
# SERVER, once. RUN ON 18 DECEMBER 2026, and not to be run again: the same day the game was given a
# name of its own, immunity-wars.flameofprometheus.com, by rename-host.sh. Run from the PC:
#
#   SERVER=deploy@<server address> bash packages/server/deploy/move-host.sh
#
# Caddy's file also serves other sites of ours, so it is never rewritten from setup.sh: it is
# copied, and in the copy four site names are renamed where they stand and one block is appended.
#   immunity-wars.kartikchaudhary.com        -> play.flameofprometheus.com
#   tutor.immunity-wars.kartikchaudhary.com  -> tutor.flameofprometheus.com
#   uat.immunity-wars.kartikchaudhary.com    -> uat.flameofprometheus.com
#   class.immunity-wars.kartikchaudhary.com  -> class.flameofprometheus.com
# Everything inside each block is kept as it is. The appended block keeps the old game name for what
# was handed out with it (setup.sh writes the same block): the relay and the counts for the Android
# app before store build code 5, /play for printed QR codes, and a worker at /sw.js that removes
# itself, so a browser that had installed the web app reaches the redirect. Every other path is a
# 301 to the new name. The other three old names are not kept.
#
# The copy must differ from the file by exactly those renamed lines and the appended block, and must
# validate; the old file is kept under a dated name, and Caddy is reloaded, not restarted. Then the
# tutor's settings name its new address and the UAT game's, and the tutor is restarted. Run again, it
# finds the move made and changes nothing.
set -euo pipefail
SERVER="${SERVER:?set SERVER=deploy@<server address>}"
SSH=ssh
[ -x /c/Windows/System32/OpenSSH/ssh.exe ] && SSH=/c/Windows/System32/OpenSSH/ssh.exe

"$SSH" -o BatchMode=yes "$SERVER" "sudo bash -s" <<'REMOTE'
set -euo pipefail
CADDY=/etc/caddy/Caddyfile
OLD=immunity-wars.kartikchaudhary.com
NEW=play.flameofprometheus.com
STAMP="$(date +%Y%m%d-%H%M%S)"
COPY="$(mktemp /etc/caddy/Caddyfile.move.XXXXXX)"
cp "$CADDY" "$COPY"

RENAMED=0
for pair in "$OLD:$NEW" "tutor.$OLD:tutor.flameofprometheus.com" "uat.$OLD:uat.flameofprometheus.com" "class.$OLD:class.flameofprometheus.com"; do
  from="${pair%%:*}"; to="${pair##*:}"
  have_from="$(grep -c -x -F "$from {" "$COPY" || true)"
  have_to="$(grep -c -x -F "$to {" "$COPY" || true)"
  if [ "$have_to" = 1 ]; then echo "$to: already there."; continue; fi
  if [ "$have_from" != 1 ]; then echo "Refused: '$from {' is in Caddy's file $have_from times, not once."; rm -f "$COPY"; exit 1; fi
  sed -i "s/^${from//./\\.} {\$/$to {/" "$COPY"
  RENAMED=$((RENAMED + 1))
  echo "$from -> $to"
done

APPENDED=0
if ! grep -q -x -F "$OLD {" "$COPY"; then
  cat >> "$COPY" <<'BLOCK'

# The old name of the game (docs/LOOK_PLAN.md §61, 18 December 2026): it moved to
# play.flameofprometheus.com. What was handed out with this name stays here: the relay and the counts
# for the Android app before store build code 5, and /play for printed QR codes. A browser that had
# installed the web app is given a worker that removes itself, so it reaches the redirect. Every other
# path is a 301 to the new name. Keep it at least a year, and while kartikchaudhary.com is paid.
immunity-wars.kartikchaudhary.com {
	@playAndroid {
		path /play /play/
		header_regexp User-Agent (?i)android
	}
	redir @playAndroid https://play.google.com/store/apps/details?id=com.kartikchaudhary.immunitywars 302
	@playOther {
		path /play /play/
		not header_regexp User-Agent (?i)android
	}
	redir @playOther https://play.flameofprometheus.com/ 302
	handle /relay {
		reverse_proxy 127.0.0.1:8787
	}
	handle /count {
		reverse_proxy 127.0.0.1:8787
	}
	handle /sw.js {
		header Content-Type "text/javascript; charset=utf-8"
		header Cache-Control "no-cache"
		respond <<JS
			self.addEventListener('install', () => self.skipWaiting());
			self.addEventListener('activate', (event) => event.waitUntil((async () => {
				for (const key of await caches.keys()) await caches.delete(key);
				await self.registration.unregister();
				for (const page of await self.clients.matchAll({ type: 'window' })) page.navigate(page.url);
			})()));
			JS 200
	}
	handle {
		redir https://play.flameofprometheus.com{uri} 301
	}
}
BLOCK
  APPENDED=1
fi

if [ "$RENAMED" = 0 ] && [ "$APPENDED" = 0 ]; then
  echo "Caddy's file has the move already."; rm -f "$COPY"
else
  REMOVED="$(diff "$CADDY" "$COPY" | grep -c '^<' || true)"
  if [ "$REMOVED" != "$RENAMED" ]; then echo "Refused: the copy changes $REMOVED lines, not the $RENAMED renamed."; diff "$CADDY" "$COPY" || true; rm -f "$COPY"; exit 1; fi
  if diff "$CADDY" "$COPY" | grep '^<' | grep -v -E '^< (tutor\.|uat\.|class\.)?immunity-wars\.kartikchaudhary\.com \{$'; then
    echo "Refused: the copy changes a line that is not a site's name."; rm -f "$COPY"; exit 1
  fi
  caddy validate --config "$COPY" --adapter caddyfile >/dev/null 2>&1 || { echo "Refused: the copy does not validate."; caddy validate --config "$COPY" --adapter caddyfile; rm -f "$COPY"; exit 1; }
  cp -p "$CADDY" "$CADDY.before-move-$STAMP"
  chmod --reference="$CADDY" "$COPY"; chown --reference="$CADDY" "$COPY"
  mv "$COPY" "$CADDY"
  systemctl reload caddy
  echo "Caddy's file: $RENAMED names moved, old game name kept: $APPENDED. Reloaded. Before: $CADDY.before-move-$STAMP"
fi

SETTINGS=/etc/immunity-wars/tutor.env
if [ -f "$SETTINGS" ]; then
  WANT_PUBLIC=PUBLIC_ORIGIN=https://tutor.flameofprometheus.com
  WANT_UAT=UAT_ORIGIN=https://uat.flameofprometheus.com
  if grep -q -x -F "$WANT_PUBLIC" "$SETTINGS" && grep -q -x -F "$WANT_UAT" "$SETTINGS"; then
    echo "The tutor's settings name the new addresses already."
  else
    cp -p "$SETTINGS" "$SETTINGS.before-move-$STAMP"
    sed -i -e '/^PUBLIC_ORIGIN=/d' -e '/^UAT_ORIGIN=/d' "$SETTINGS"
    printf '%s\n%s\n' "$WANT_PUBLIC" "$WANT_UAT" >> "$SETTINGS"
    systemctl restart immunity-wars-tutor
    sleep 2
    systemctl is-active --quiet immunity-wars-tutor && echo "The tutor runs with its new addresses." || { echo "The tutor did not start: put back $SETTINGS.before-move-$STAMP"; exit 1; }
  fi
fi
REMOTE
