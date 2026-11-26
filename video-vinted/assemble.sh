#!/bin/bash
# Assemble les images + la bande-son en MP4 (H.264, 30 i/s, 1080x1920, haute qualité)
cd "$(dirname "$0")"
ffmpeg -y -loglevel error -framerate 30 -i frames/f%05d.jpg -i build/audio.m4a \
  -c:v libx264 -preset slow -crf 16 -tune animation -pix_fmt yuv420p -profile:v high -level 4.2 -c:a aac -b:a 256k -shortest -movflags +faststart video_vinted_3d.mp4
ffprobe -v error -show_entries format=duration,size,bit_rate -show_entries stream=codec_name,width,height,r_frame_rate -of default=nw=1 video_vinted_3d.mp4
