#!/usr/bin/env bash
# Makes a loop for the frames out of a piece of film, in all the sizes the site uses.
# Then describe it in src/lib/art.ts. Needs ffmpeg with libaom.
#
#   scripts/add-clip.sh ID FILM START SECONDS SIZE:X:Y [colour|dark]
#
# SIZE:X:Y is the square to cut out: how big, and how far from the left and the top, in pixels.
set -euo pipefail
[[ $# -ge 5 ]] || { sed -n '2,7s/^# \{0,1\}//p' "$0"; exit 1; }
id=$1 film=$2 start=$3 seconds=$4 look=${6:-}
IFS=: read -r size x y <<<"$5"

cd "$(dirname "$0")/.."
art=src/lib/art/$id card=src/lib/server/cards/$id.jpg
run() { ffmpeg -nostdin -v error -y "$@"; }
loop=$(mktemp --suffix=.mkv)
trap 'rm -f "$loop"' EXIT

# All the numbers for looks and quality below were set by eye, on faces: with less, eyes smear. A
# loop comes to 30 to 400 kB.

# Old prints have faded: stretch black and white back to full, evenly enough not to flicker.
grade='hue=s=0,normalize=smoothing=40:independence=0,eq=contrast=1.06'
[[ $look == dark ]] && grade+=',eq=gamma=1.6'
[[ $look == colour ]] && grade='eq=contrast=1.08:saturation=1.15'

# Forwards and then backwards, so it never jumps. 12 frames a second is plenty for old film, and
# 960 pixels more than any size below.
# src/lib/story.ts counts on both.
run -ss "$start" -t "$seconds" -i "$film" -an -filter_complex "
	crop=$size:$size:$x:$y,scale=960:960:flags=lanczos,fps=12,$grade,split[there][b];
	[b]reverse,trim=start_frame=1,setpts=PTS-STARTPTS[back];
	[there][back]concat=n=2,format=yuv420p" -c:v ffv1 "$loop"

avif() { run -i "$loop" -vf "$1" -c:v libaom-av1 -crf "$2" -b:v 0 -cpu-used 4 "$3"; }
avif scale=480:-1 34 "$art.avif"
# In the list on the home page, where a dozen may be moving at once.
avif crop=ih*4/5:ih,scale=160:200,fps=8 38 "$art-thumb.avif"

# For the story, which is drawn in a canvas: every browser that can make films can read this one.
# Smaller than it's drawn there, which old film doesn't show, to keep it near 250 kB.
run -i "$loop" -vf scale=576:-1 -c:v libx264 -crf 27 -preset veryslow -movflags +faststart "$art-story.mp4"

# The first frame stands in while it loads, for less motion, and in the preview pictures.
still() { run -i "$loop" -frames:v 1 -vf "$1" "${@:3}" "$2"; }
still scale=480:-1 "$art-still.webp" -q:v 72
still crop=ih*4/5:ih,scale=160:200 "$art-thumb.webp" -q:v 60
still crop=ih*456/630:ih,scale=456:630 "$card" -q:v 3
