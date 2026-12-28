#!/bin/zsh
# Ded, Babka, Vnuchka and Zhuchka are not sculpted by code: a generated body, build/hero/<name>/source.glb, gets our skeleton, our stance and a repaired picture.
# tools/hero.sh does all four, tools/hero.sh ded only him.
cd "${0:h}/.."; [[ $# == 0 ]] && set -- ded babka vnuchka zhuchka
mkdir -p build/models
make() {
  W=build/hero/$1; [[ -f $W/source.glb ]] || { echo "no $W/source.glb"; return 1; }
  for n in unpack face $1 paint; do
    blender -b --factory-startup -P tools/hero/$n.py -- $1 > $W/$n.log 2>&1
    grep -E "Error|line [0-9]" $W/$n.log && return 1
  done; return 0
}
jobs=(); for who in $@; do make $who & jobs+=$!; done
for j in $jobs; do wait $j || exit 1; done
node tools/pack-models.mjs
