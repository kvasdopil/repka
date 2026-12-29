#!/bin/zsh
# Things made by Tripo, not people: the full mesh, models/source/<name>.glb, becomes one the game can carry, models/<name>.bin.gz, and three pictures in art/src.
# tools/thing.sh does all of them, tools/thing.sh girya only the kettlebell in the stone; kreslo is the mole's armchair, disk the rusty plate, kost the mammoth bone, syr the mouse's cheese, izba the hut, magnitofon the boombox, pen the stump, kolodec the well, budka the kennel, chugun the plain one that all the others are cast from. Then npm run build -- art.
cd "${0:h}/.."; typeset -A TRIANGLES=(girya 10000 chugun 5000 kreslo 24000 disk 8000 kost 6000 syr 6000 izba 30000 magnitofon 14000 pen 8000 kolodec 18000 budka 16000); [[ $# == 0 ]] && set -- ${(k)TRIANGLES}
for n in $@; do
  W=build/things; mkdir -p $W build/models
  node tools/hero/plain.mjs models/source/$n.glb $W/$n.glb || exit 1
  blender -b --factory-startup -P tools/thing.py -- $n $W/$n.glb $TRIANGLES[$n] > $W/$n.log 2>&1
  grep -E "Error|line [0-9]" $W/$n.log && exit 1
  grep -E "THING (full|slim|size)" $W/$n.log
done
node tools/pack-models.mjs $@
