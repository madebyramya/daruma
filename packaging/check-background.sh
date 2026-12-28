#!/bin/bash
set -euo pipefail
mount=$(hdiutil attach -readonly -nobrowse -noautoopen -plist "$1" | /usr/bin/python3 -c 'import plistlib,sys; print(next(e["mount-point"] for e in plistlib.loads(sys.stdin.buffer.read())["system-entities"] if "mount-point" in e))')
trap 'hdiutil detach "$mount"' EXIT
codesign --verify --deep --strict "$mount/Daruma.app"
dist/mac-release/tools/bin/python - "$mount" <<'PY' | swift -module-cache-path dist/mac-release/swift-cache packaging/check-background.swift "$mount"
from ds_store import DSStore
import sys
with DSStore.open(sys.argv[1] + '/.DS_Store','r') as d:
    assert d['.']['icvp']['backgroundType'] == 2
    sys.stdout.buffer.write(d['.']['pBBk'].to_bytes())
PY
