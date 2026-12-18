#!/usr/bin/env bash
# The game's own name (docs/LOOK_PLAN.md §61, corrected 18 December 2026), ON THE LIVE SERVER, once,
# after move-host.sh. Run from the PC:
#
#   SERVER=deploy@<server address> bash packages/server/deploy/rename-host.sh
#
# move-host.sh gave the game play.flameofprometheus.com, a name every other game would need. So:
#   play.flameofprometheus.com   -> immunity-wars.flameofprometheus.com
#   uat.flameofprometheus.com    -> uat.immunity-wars.flameofprometheus.com
#   class.flameofprometheus.com  -> class.immunity-wars.flameofprometheus.com
# tutor.flameofprometheus.com stays: it is a service every game may use. The old kartikchaudhary.com
# block now sends its pages to the new name. play.flameofprometheus.com gets a block of its own: a 302
# to the company's page of all the games (flameofprometheus.com/games.html, on his word, 18 December
# 2026), and at /sw.js the worker that removes itself, for a browser that opened the game there in the
# hour it lived at that name. A 302 and not a 301, so that where it leads can change.
#
# As move-host.sh: Caddy's file holds other sites of ours, so it is copied, changed only where those
# names stand, required to differ by exactly those lines plus the appended block, validated, kept
# under a dated name, and Caddy reloaded, not restarted. Then the tutor's settings name the UAT
# game's new address, and the tutor is restarted. Run again, it finds the change made and stops.
set -euo pipefail
SERVER="${SERVER:?set SERVER=deploy@<server address>}"
SSH=ssh
[ -x /c/Windows/System32/OpenSSH/ssh.exe ] && SSH=/c/Windows/System32/OpenSSH/ssh.exe

"$SSH" -o BatchMode=yes "$SERVER" "sudo bash -s" <<'REMOTE'
set -euo pipefail
CADDY=/etc/caddy/Caddyfile
GAME=immunity-wars.flameofprometheus.com
STAMP="$(date +%Y%m%d-%H%M%S)"
COPY="$(mktemp /etc/caddy/Caddyfile.rename.XXXXXX)"
cp "$CADDY" "$COPY"

if grep -q -x -F "$GAME {" "$COPY"; then
  echo "Caddy's file has the game's own name already."; rm -f "$COPY"
else
  for from in play uat class; do
    n="$(grep -c -x -F "$from.flameofprometheus.com {" "$COPY" || true)"
    [ "$n" = 1 ] || { echo "Refused: '$from.flameofprometheus.com {' is in Caddy's file $n times, not once."; rm -f "$COPY"; exit 1; }
  done
  # Every mention of the three names, and nothing else, is changed: the site names, and the old
  # name's two redirects and its comment, which pointed at play.
  sed -i -e 's/\buat\.flameofprometheus\.com\b/uat.immunity-wars.flameofprometheus.com/g' \
         -e 's/\bclass\.flameofprometheus\.com\b/class.immunity-wars.flameofprometheus.com/g' \
         -e 's/\bplay\.flameofprometheus\.com\b/immunity-wars.flameofprometheus.com/g' "$COPY"
  cat >> "$COPY" <<'BLOCK'

# play.flameofprometheus.com (18 December 2026): the game's name for an hour, kept free for a page of
# all the games: a 302 to the company's games page, and a worker at /sw.js that removes itself, so a
# browser that opened the game here reaches the redirect.
play.flameofprometheus.com {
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
		redir https://flameofprometheus.com/games.html 302
	}
}
BLOCK
  BAD="$(diff "$CADDY" "$COPY" | grep '^<' | grep -v -E '(play|uat|class)\.flameofprometheus\.com' || true)"
  [ -z "$BAD" ] || { echo "Refused: the copy changes a line that names none of the three:"; echo "$BAD"; rm -f "$COPY"; exit 1; }
  caddy validate --config "$COPY" --adapter caddyfile >/dev/null 2>&1 || { echo "Refused: the copy does not validate."; caddy validate --config "$COPY" --adapter caddyfile; rm -f "$COPY"; exit 1; }
  echo "Changed lines:"; diff "$CADDY" "$COPY" | grep '^[<>]' | grep -v '^> 	' | head -20 || true
  cp -p "$CADDY" "$CADDY.before-rename-$STAMP"
  chmod --reference="$CADDY" "$COPY"; chown --reference="$CADDY" "$COPY"
  mv "$COPY" "$CADDY"
  systemctl reload caddy
  echo "Caddy's file: the game, UAT and class have their own names; play. is a redirect. Reloaded. Before: $CADDY.before-rename-$STAMP"
fi

SETTINGS=/etc/immunity-wars/tutor.env
WANT_UAT=UAT_ORIGIN=https://uat.immunity-wars.flameofprometheus.com
if [ -f "$SETTINGS" ]; then
  if grep -q -x -F "$WANT_UAT" "$SETTINGS"; then
    echo "The tutor's settings name the UAT game's new address already."
  else
    cp -p "$SETTINGS" "$SETTINGS.before-rename-$STAMP"
    sed -i '/^UAT_ORIGIN=/d' "$SETTINGS"
    printf '%s\n' "$WANT_UAT" >> "$SETTINGS"
    systemctl restart immunity-wars-tutor
    sleep 2
    systemctl is-active --quiet immunity-wars-tutor && echo "The tutor runs with the UAT game's new address." || { echo "The tutor did not start: put back $SETTINGS.before-rename-$STAMP"; exit 1; }
  fi
fi
REMOTE
