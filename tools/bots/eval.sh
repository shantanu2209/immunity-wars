#!/usr/bin/env bash
# eval.sh <built dir> <level.json> <training|normal|hard> <first deal> <games> <results file>
set -euo pipefail
for i in 0 1 2 3; do STEP=4 node "$1/run.mjs" "$3" $(($4 + i)) $(($5 / 4)) 100000 "$(cat "$2")" & done > "$6"
wait
node -e "const r=require('fs').readFileSync(process.argv[1],'utf8').trim().split('\n').map(JSON.parse);console.log(r.filter(x=>x.won).length+' of '+r.length+' won')" "$6"
