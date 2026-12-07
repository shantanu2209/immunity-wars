#!/usr/bin/env bash
# Puts the tutor's Anthropic API key on the server, typed by its holder in his own terminal:
#
#   ssh -t deploy@<server address> sudo /usr/local/sbin/iw-tutor-set-key
#
# The key is read without being shown, written to a file only root and the tutor's service user can
# read, and never printed, logged or kept anywhere else. It is never in this repository, which is
# public, and never typed into a chat.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run it with sudo."; exit 1; }
id iw-tutor >/dev/null 2>&1 || { echo "The tutor is not installed on this server yet (no iw-tutor user)."; exit 1; }

printf 'Paste the tutor-server key and press Enter (nothing will show as you paste): '
IFS= read -rs KEY
echo
KEY="$(printf '%s' "$KEY" | tr -d '[:space:]')"
case "$KEY" in
  sk-ant-*) ;;
  *) echo "That does not look like an Anthropic key: it should start with sk-ant-. Nothing was saved."; exit 1 ;;
esac

FILE=/etc/immunity-wars/tutor-key.env
umask 077
printf 'ANTHROPIC_API_KEY=%s\n' "$KEY" > "$FILE.new"
unset KEY
chown root:iw-tutor "$FILE.new"
chmod 0640 "$FILE.new"
mv "$FILE.new" "$FILE"
echo "Saved. Only the tutor's service can read it."

if systemctl is-enabled immunity-wars-tutor >/dev/null 2>&1; then
  systemctl restart immunity-wars-tutor
  echo "The tutor was restarted with the new key."
fi
