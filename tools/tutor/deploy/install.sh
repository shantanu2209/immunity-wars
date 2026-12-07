#!/usr/bin/env bash
# Prepares the tutor's place on the server: its own system user, its folders, its settings file and
# the command that takes its key. Safe to run again: the session secret is kept if it exists, so a
# rerun does not sign anyone out, and the key file is never touched here.
#
#   sudo bash install.sh <google client id> <allowed emails, comma separated>
#
# Both values are given when it is run and are not written in this repository: the addresses are
# personal data, and the repository is public.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run it with sudo."; exit 1; }
CLIENT_ID="${1:?the Google sign-in client id}"
EMAILS="${2:?the allowed Google accounts, comma separated}"
HERE="$(cd "$(dirname "$0")" && pwd)"

id iw-tutor >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin iw-tutor
install -d -m 0755 -o root -g root /opt/immunity-wars/tutor /opt/immunity-wars/tutor/releases
install -d -m 0750 -o root -g iw-tutor /etc/immunity-wars

SETTINGS=/etc/immunity-wars/tutor.env
SECRET=""
[ -f "$SETTINGS" ] && SECRET="$(grep '^SESSION_SECRET=' "$SETTINGS" | cut -d= -f2- || true)"
[ "${#SECRET}" -ge 32 ] || SECRET="$(openssl rand -hex 32)"

umask 027
cat > "$SETTINGS.new" <<SETTINGS_END
PORT=8789
HOST=127.0.0.1
PUBLIC_ORIGIN=https://tutor.immunity-wars.kartikchaudhary.com
GOOGLE_CLIENT_ID=$CLIENT_ID
ALLOWED_EMAILS=$EMAILS
SESSION_SECRET=$SECRET
SETTINGS_END
chown root:iw-tutor "$SETTINGS.new"
chmod 0640 "$SETTINGS.new"
mv "$SETTINGS.new" "$SETTINGS"

install -m 0755 -o root -g root "$HERE/set-key.sh" /usr/local/sbin/iw-tutor-set-key
echo "Installed. Key command: sudo /usr/local/sbin/iw-tutor-set-key"
