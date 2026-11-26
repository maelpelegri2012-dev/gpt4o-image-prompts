#!/bin/bash
# Chaîne complète pour une vidéo dont script.json + build_storyboard.py (ou storyboard.json) existent : ./run_video.sh <video>
set -e; cd "$(dirname "$0")"; V=$1
python3 py/tts.py $V && python3 py/align.py $V && python3 py/lipsync.py $V
[ -f videos/$V/build_storyboard.py ] && python3 videos/$V/build_storyboard.py
RS=${RS:-1.5} node render.cjs $V ${WORKERS:-4}
python3 py/audio.py $V
./assemble.sh $V
python3 py/qa.py $V audio
