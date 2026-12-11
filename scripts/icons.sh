#!/bin/sh
# Regenerate app icons from assets/icon.svg. Needs ImageMagick (`magick`).
set -e
cd "$(dirname "$0")/.."
SRC=assets/icon.svg
OUT=public
render() { magick -background none -density 288 "$SRC" -resize "$1x$1" "$OUT/$2"; }
render 192 pwa-192x192.png
render 512 pwa-512x512.png
render 512 maskable-512x512.png
render 180 apple-touch-icon.png
render 64 favicon-64.png
cp "$SRC" "$OUT/favicon.svg"

# iOS splash screens: the cameo without its oxblood square, centred on paper.
# Portrait iPhones only; each size needs a matching <link> in index.html.
PAPER='#f4ecd8'
CAMEO="${TMPDIR:-/tmp}/personae-cameo-$$.svg"
grep -v '<rect' "$SRC" > "$CAMEO"
mkdir -p "$OUT/splash"
rm -f "$OUT"/splash/*.png
splash() { # width height
  magick -size "$1x$2" "xc:$PAPER" \
    \( -background none -density 576 "$CAMEO" -trim +repage -resize "$(($1 / 3))x" \) \
    -gravity center -composite -strip "$OUT/splash/splash-$1x$2.png"
}
splash 1320 2868 # 16 Pro Max, 17 Pro Max
splash 1206 2622 # 16 Pro, 17, 17 Pro
splash 1260 2736 # Air
splash 1290 2796 # 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
splash 1179 2556 # 14 Pro, 15, 15 Pro, 16
splash 1284 2778 # 12 Pro Max, 13 Pro Max, 14 Plus
splash 1170 2532 # 12, 12 Pro, 13, 13 Pro, 14, 16e
splash 1125 2436 # X, XS, 11 Pro, 12 mini, 13 mini
splash 1242 2688 # XS Max, 11 Pro Max
splash 828 1792  # XR, 11
splash 750 1334  # 8, SE 2nd and 3rd gen
rm -f "$CAMEO"
