#!/bin/bash
set -euo pipefail
: "${DARUMA_SIGN_ID:?Set the Developer ID Application identity}"
out=dist/mac-release
for arch in arm64 x64; do
  name=Apple-Silicon
  if [[ "$arch" == x64 ]]; then name=Intel; fi
  app="$out/Daruma-darwin-$arch/Daruma.app"
  dmg="$out/Daruma-Mac-$name.dmg"
  codesign --verify --deep --strict "$app"
  codesign -dvv "$app" 2>&1 | grep '^Authority=Developer ID Application:' >/dev/null
  "$out/tools/bin/python" packaging/build-dmg.py "$arch" "$dmg"
  codesign --sign "$DARUMA_SIGN_ID" --timestamp "$dmg"
  codesign --verify --strict "$dmg"
  hdiutil verify "$dmg" >/dev/null
  bash packaging/check-background.sh "$dmg"
  echo "Verified $dmg"
done
