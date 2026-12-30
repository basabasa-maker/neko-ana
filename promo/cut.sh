#!/bin/zsh
# 撮ったコマと音を20秒の縦動画にまとめる
cd "${0:A:h}/../dist/film" || exit 1; rm -f all.txt
for c in a b c d e f; do for f in ${c}[0-9][0-9][0-9].jpg; do echo "file '$f'\nduration 0.0333333" >> all.txt; done; done
ffmpeg -v error -y -r 30 -f concat -safe 0 -i all.txt -i film.wav -vf "fps=30,scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p" -af "loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000,afade=t=out:st=19.6:d=0.4" -c:v libx264 -preset slow -crf 16 -maxrate 14M -bufsize 20M -profile:v high -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -t 20 -movflags +faststart ../../promo/out/marunomi-story-20s.mp4
