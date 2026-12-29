#!/bin/zsh
# Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot, Repka, Gus and Kolobok are not sculpted by code: a generated body, models/source/<name>.glb, gets our skeleton, our stance and a repaired picture.
# tools/hero.sh does all ten, tools/hero.sh ded only him.
cd "${0:h}/.."; [[ $# == 0 ]] && set -- ded babka vnuchka zhuchka koshka myshka krot repka gus kolobok
mkdir -p build/models
make() {
  W=build/hero/$1; mkdir -p $W; [[ -f models/source/$1.glb ]] || { echo "no models/source/$1.glb"; return 1; }
  for n in unpack face enlarge armpit mouth $1 paint; do
    blender -b --factory-startup -P tools/hero/$n.py -- $1 > $W/$n.log 2>&1
    grep -E "Error|line [0-9]" $W/$n.log && return 1
  done; return 0
}
jobs=(); for who in $@; do make $who & jobs+=$!; done
for j in $jobs; do wait $j || exit 1; done
node tools/pack-models.mjs $@
