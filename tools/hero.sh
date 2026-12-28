#!/bin/zsh
# Ded is not sculpted by code: a generated mesh, build/hero/source.glb, is rebuilt, repainted, given a skeleton and packed.
# tools/hero.sh does all of it (about a minute), `tools/hero.sh fit` only the last step: the shape of the face and the beard, and the pose.
cd "${0:h}/.."; W=build/hero; mkdir -p $W
run() { for n in $@; do blender -b --factory-startup -P tools/hero/$n.py > $W/$n.log 2>&1; grep -E "Error|line [0-9]" $W/$n.log && exit 1; done; }
if [[ $1 != fit ]]; then
  [[ -f $W/source.glb ]] || { echo "no $W/source.glb"; exit 1; }
  run retopo; { run clean face beard colours } & { run heat } & wait
  node tools/hero/pictures.mjs
fi
run fit
node tools/pack-models.mjs
