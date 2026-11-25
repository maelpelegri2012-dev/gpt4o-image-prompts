#!/bin/bash
# Assemble les images + la bande-son en MP4 (H.264, 30 i/s, 1080x1920)
cd "$(dirname "$0")"
ffmpeg -y -loglevel error -framerate 30 -i frames/f%05d.jpg -i build/audio.m4a \
  -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -profile:v high -c:a copy -shortest -movflags +faststart video_vinted_3d.mp4
ffprobe -v error -show_entries format=duration,size -of csv=p=0 video_vinted_3d.mp4
