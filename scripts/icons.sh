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
