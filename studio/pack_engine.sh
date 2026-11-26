#!/bin/bash
# Empaquette le moteur (sans node_modules, voix, polices, images, MP4) -> ../studio-engine.zip
cd "$(dirname "$0")/.." && rm -f studio-engine.zip
zip -rq studio-engine.zip studio -x 'studio/node_modules/*' 'studio/voices/*' 'studio/fonts/*' 'studio/videos/*/frames/*' 'studio/videos/*/build/*' 'studio/videos/*/*.mp4' 'studio/videos/*/*.png' 'studio/*.log' 'studio/__pycache__/*' 'studio/py/__pycache__/*'
# garde les scripts/storyboards/légendes des vidéos déjà produites (build/ exclu)
ls -la studio-engine.zip
