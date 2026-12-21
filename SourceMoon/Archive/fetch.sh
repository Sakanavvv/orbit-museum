#!/bin/sh
# Rebuild reference copies without touching the museum's imported assets.
set -eu
cd "$(dirname "$0")"
mkdir -p .cache/rebuild/Moon .cache/rebuild/Journey
cd .cache/rebuild
base=https://assets.science.nasa.gov/dynamicimage/assets/science/psd
get() {
  curl --fail --silent --show-error --location --retry 2 --max-time 180 "$2" --output "$1"
}
get Moon/pano.jpg 'https://images-assets.nasa.gov/image/jsc2008e040725/jsc2008e040725~large.jpg'
get Moon/earthrise.jpg "$base/solar/2023/09/a/as08-14-2383.jpg?w=1600&fit=clip"
get Moon/boot.jpg "$base/lunar-science/2023/09/GPN-2001-000014.jpg?w=1280&fit=clip"
get Moon/lm.jpg "$base/lunar-science/2023/09/as11_44_6642.jpg?w=1600&fit=clip"
get Moon/rover.jpg "$base/solar/2023/09/a/as15-86-11603.jpg?w=1280&fit=clip"
get Moon/apollo17.jpg "$base/solar/2023/09/6/610213main_S73-22871_full-1.jpg?w=1600&fit=clip"
get Journey/viking.jpg "$base/mars/downloadable_items/3/4/34282_Mars-Viking1-Lander-Color-Image-PIA00563.jpg?w=1440&fit=clip"
get Journey/pathfinder.jpg "$base/photojournal/pia/pia00/pia00631/PIA00631.jpg?w=1000&fit=clip"
get Journey/curiosity.jpg "$base/photojournal/pia/pia20/pia20844/PIA20844.jpg?w=1500&fit=clip"
get source.mov 'https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a010400/a010451/One_Small_Step_Comparison_to_Restored_to_Original_wipe_to_Restored_H264_720p.mov'
ffmpeg -nostdin -hide_banner -loglevel warning -y -i source.mov -map 0:v:0 -map 0:a:0 -map_metadata -1 -c:v libx264 -preset fast -crf 23 -maxrate 1340k -bufsize 2000k -pix_fmt yuv420p -threads 3 -af volume=17dB -c:a aac -b:a 96k -movflags +faststart Moon/film.mp4
