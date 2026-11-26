#!/bin/bash
# Assemble images + bande-son : ./assemble.sh <video>  ->  videos/<video>/video_<video>.mp4 (1080x1920, H.264) + version légère
cd "$(dirname "$0")"; V=videos/$1
ffmpeg -y -loglevel error -framerate 30 -i $V/frames/f%05d.jpg -i $V/build/audio.m4a -c:v libx264 -preset slow -crf 18 -tune animation -pix_fmt yuv420p -profile:v high -level 4.2 -c:a aac -b:a 256k -shortest -movflags +faststart $V/video_$1.mp4
ffmpeg -y -loglevel error -i $V/video_$1.mp4 -vf scale=720:1280 -c:v libx264 -preset medium -crf 26 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart $V/video_$1_leger.mp4
ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_name,width,height,r_frame_rate -of default=nw=1 $V/video_$1.mp4
ls -la $V/video_$1*.mp4
