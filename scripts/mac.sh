#!/bin/bash
# Standalone development bundle for this Mac, with a local ad-hoc signature.
set -eu
cd "$(dirname "$0")/.."
host="${THREERT_ROOT:-$HOME/Library/Caches/asia-rt/engine}"
out="out/Three Body Atlas RT.app"
src=.threert/desktop
stage=$(mktemp -d)
app="$stage/Three Body Atlas RT.app"
mac="$app/Contents/MacOS"
res="$app/Contents/Resources"
mkdir -p "$mac" "$res" out "$stage/Atlas.iconset"
cp "$src/threert-hybrid" "$mac/AtlasRT"
for item in hud.js runtime.js sample.js app.json _assets; do
  cp -R "$src/$item" "$res/"
  ln -s "../Resources/$item" "$mac/$item"
done
cp LICENSE "$res/LICENSE.txt"
cp "$host/LICENSE" "$res/ThreeRT-MIT.txt"
cp node_modules/three/LICENSE "$res/Three-MIT.txt"
cp docs/sources.md "$res/sources.md"
sips -c 1072 1072 docs/ice.jpg -s format png --out "$stage/Atlas.png" >/dev/null
for s in 16 32 128 256 512; do
  sips -z "$s" "$s" "$stage/Atlas.png" --out "$stage/Atlas.iconset/icon_${s}x${s}.png" >/dev/null
  sips -z "$((s*2))" "$((s*2))" "$stage/Atlas.png" --out "$stage/Atlas.iconset/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$stage/Atlas.iconset" -o "$res/Atlas.icns"
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleExecutable</key><string>AtlasRT</string>
  <key>CFBundleName</key><string>Three Body Atlas RT</string>
  <key>CFBundleIdentifier</key><string>com.cellinlab.atlasrt</string>
  <key>CFBundleVersion</key><string>4</string>
  <key>CFBundleShortVersionString</key><string>0.4.0</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleIconFile</key><string>Atlas</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
plutil -lint "$app/Contents/Info.plist"
codesign --force --sign - "$app"
codesign --verify --deep --strict --verbose=2 "$app"
if [[ -e "$out" ]]; then mv "$out" "$stage/previous.app"; fi
mv "$app" "$out"
echo "$out"
