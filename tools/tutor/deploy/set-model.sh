#!/usr/bin/env bash
# Chooses the model the tutor answers with, without a new release (docs/LOOK_PLAN.md §48):
#
#   ssh -t deploy@<server address> sudo /usr/local/sbin/iw-tutor-model sonnet    # about half the cost
#   ssh -t deploy@<server address> sudo /usr/local/sbin/iw-tutor-model opus      # the default
#   ssh -t deploy@<server address> sudo /usr/local/sbin/iw-tutor-model           # says which is in use
#
# It writes one line to a file the service reads and restarts the tutor. The first question after a
# change loads the game's text into the new model's cache, so it costs that once.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run it with sudo."; exit 1; }
FILE=/etc/immunity-wars/tutor-model.env

case "${1:-}" in
  opus) MODEL=claude-opus-5-5 ;;
  sonnet) MODEL=claude-sonnet-5-5 ;;
  "")
    if [ -f "$FILE" ]; then cat "$FILE"; else echo "TUTOR_MODEL is not set: the tutor uses its default, claude-opus-5-5."; fi
    exit 0 ;;
  *) echo "Say opus or sonnet."; exit 1 ;;
esac

umask 022
printf 'TUTOR_MODEL=%s\n' "$MODEL" > "$FILE.new"
mv "$FILE.new" "$FILE"
systemctl restart immunity-wars-tutor
sleep 1
echo "The tutor now answers with $MODEL: $(curl -s 127.0.0.1:8789/api/health)"
