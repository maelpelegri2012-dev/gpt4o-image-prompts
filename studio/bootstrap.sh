#!/bin/bash
# Prépare une machine neuve : dépendances, voix Piper, polices. Usage : ./bootstrap.sh   (depuis le dossier studio/)
set -e; cd "$(dirname "$0")"
[ -f index.html ] || { [ -f engine_index.html ] && cp engine_index.html index.html; }
chmod +x *.sh 2>/dev/null || true
[ -d node_modules/three ] || npm install --no-audit --no-fund --silent
python3 -c "import piper, faster_whisper, scipy, numpy; from PIL import Image" 2>/dev/null || python3 -m pip install -q --ignore-installed piper-tts faster-whisper scipy numpy pillow
mkdir -p voices fonts
for f in fr_FR-siwis-medium.onnx fr_FR-siwis-medium.onnx.json; do
  [ -s voices/$f ] || curl -sSL -o voices/$f "https://huggingface.co/rhasspy/piper-voices/resolve/main/fr/fr_FR/siwis/medium/$f"
done
for w in ExtraBold Black Bold SemiBold; do
  [ -s fonts/InterDisplay-$w.otf ] || cp /usr/share/fonts/opentype/inter/InterDisplay-$w.otf fonts/ 2>/dev/null || true
done
ls -la voices fonts | head -20; echo "bootstrap OK"
