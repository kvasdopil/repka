#!/bin/zsh
# Sculpt every character (or the named ones) in parallel, then pack them for the game.
cd "${0:h}/.."; L=$(mktemp -d); A=($@); [[ ${#A} == 0 ]] && A=(ded babka vnuchka zhuchka koshka myshka krot repka kolobok gus roots perekladina gora bulb kamen)
for n in $A; do blender -b --python tools/sculpt/main.py -- build/models $n > $L/$n.log 2>&1 & done; wait; grep -hE "SCULPT|Error|line [0-9]" $L/*.log; rm -r $L
node tools/pack-models.mjs
