"""Build the drag-to-install image with a Finder-compatible background bookmark."""
import argparse
from pathlib import Path

from dmgbuild import build_dmg
from ds_store import DSStore
from mac_alias import bookmark as bm


def fix_background(mount):
    # dmgbuild 1.6.5 records a volume-relative file reference. Finder on
    # Sonoma can mark it stale. Use the complete path and matching file IDs
    # of a minimal URL bookmark, retaining the original volume identity.
    image = mount / '.background.tiff'
    if not image.is_file():
        raise FileNotFoundError(image)
    with DSStore.open(str(mount / '.DS_Store'), 'r+') as store:
        bookmark = store['.']['pBBk']
        fields = bookmark.tocs[0][1]
        fields[bm.kBookmarkPath] = list(image.parts[1:])
        fields[bm.kBookmarkCNIDPath] = [
            p.stat().st_ino for p in [*reversed(image.parents), image] if p != Path('/')
        ]
        for key in (bm.kBookmarkContainingFolder, bm.kBookmarkWasFileReference,
                    bm.kBookmarkVolumeIsRoot, bm.kBookmarkUID, bm.kBookmarkUserName):
            fields.pop(key, None)
        store['.']['pBBk'] = bookmark


def build(arch, output):
    mount = None
    fixed = False

    def on_event(event):
        nonlocal mount, fixed
        if event['type'] == 'command::finished' and event.get('command') == 'hdiutil::attach' and not event['ret']:
            mount = next(Path(e['mount-point']) for e in event['output']['system-entities'] if 'mount-point' in e)
        if event['type'] == 'operation::finished' and event.get('operation') == 'dsstore::create':
            fix_background(mount)
            fixed = True

    build_dmg(output, 'Daruma', settings_file='packaging/dmg.py',
              defines={'arch': arch}, callback=on_event)
    if not fixed:
        raise RuntimeError('Missing Finder background metadata')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('arch', choices=('arm64', 'x64'))
    parser.add_argument('output')
    args = parser.parse_args()
    build(args.arch, args.output)
