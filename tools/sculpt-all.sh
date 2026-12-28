#!/bin/zsh
# Sculpt every character (or the named ones) in parallel, then pack them for the game. Ded, Babka, Vnuchka, Zhuchka, Koshka, Myshka, Krot and Repka have generated bodies, see tools/hero.sh: naming one here brings the old body back.
cd "${0:h}/.."; L=$(mktemp -d); A=($@); [[ ${#A} == 0 ]] && A=(kolobok gus roots perekladina gora bulb kamen)
for n in $A; do blender -b --python tools/sculpt/main.py -- build/models $n > $L/$n.log 2>&1 & done; wait; grep -hE "SCULPT|Error|line [0-9]" $L/*.log; rm -r $L
node tools/pack-models.mjs
