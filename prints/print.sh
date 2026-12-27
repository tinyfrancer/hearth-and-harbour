#!/bin/sh
# Prints everything again, from the shapes to public/ink. The better part of an hour on four cores.
# Wants a C++ compiler, and python with numpy, scipy, opencv and pillow.
#
# Afterwards put PRINTING up by one in src/ink/ink.ts and public/sw.js: phones keep prints for good.
set -e
cd "$(dirname "$0")"
mkdir -p out/tmp/hr out/tmp/title out/folk out/hero out/house out/icons out/job out/props out/rooms out/doors out/title out/town out/trips
for one in cave doors folk ground hero house items pieces props title work; do
  g++ -O3 -march=native -ffast-math -std=c++17 -pthread "$one.cpp" -o "$one" &
done
wait
python3 inkhero.py && python3 shade.py    # the hero, a layer for each thing they can be or wear
python3 inkfolk.py                        # townsfolk, foes and every face
python3 inkitems.py                       # the menus' icons
python3 inkwork.py && python3 inkboatedge.py
python3 inkpieces.py && python3 inkground.py && python3 towncomp.py && python3 inktiles.py && python3 inkmooring.py
python3 inkhouse.py && python3 shellsky.py
python3 inktitle.py && python3 titlecomp.py
python3 inkchart.py
python3 inkprops.py && python3 inkdoors.py && python3 inkcave.py && python3 inktrips.py
to=../public/ink
for d in folk hero house job title trips; do mkdir -p "$to/$d" && cp out/"$d"/*.webp "$to/$d/"; done
for d in folk hero house job; do cp out/"$d"/*.json "$to/$d/"; done
mkdir -p "$to/town/still" && cp out/town/*.webp "$to/town/" && cp out/town/still/*.webp "$to/town/still/"
cp out/chart.webp out/icons.webp "$to/"
