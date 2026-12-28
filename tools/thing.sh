#!/bin/zsh
# Things made by Tripo, not people: the full mesh, models/source/<name>.glb, becomes one the game can carry, models/<name>.bin.gz, and three pictures in art/src.
# tools/thing.sh does all of them, tools/thing.sh kost only the mammoth bone. Then npm run build -- art.
cd "${0:h}/.."; [[ $# == 0 ]] && set -- kost
typeset -A TRIANGLES=(kost 6000) # how many it keeps, when that is not the 24 000 of thing.py
for n in $@; do
  W=build/things; mkdir -p $W build/models
  node tools/hero/plain.mjs models/source/$n.glb $W/$n.glb || exit 1
  blender -b --factory-startup -P tools/thing.py -- $n $W/$n.glb ${TRIANGLES[$n]} > $W/$n.log 2>&1
  grep -E "Error|line [0-9]" $W/$n.log && exit 1
  grep -E "THING (full|slim|size)" $W/$n.log
done
node tools/pack-models.mjs
