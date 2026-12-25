const fs = require('node:fs')
const path = require('node:path')

// The development folder may also contain private working files.
const runtime = new Set([
  '',
  'tests',
  'LICENSE',
  'NOTICE.md',
  'doll.js',
  'embers.html',
  'embers.js',
  'farewell.js',
  'flight.js',
  'icon.png',
  'index.html',
  'label.html',
  'label.js',
  'lake.png',
  'landscape.js',
  'main.cjs',
  'package.json',
  'preload.cjs',
  'ritual.js',
  'shell.png',
  'snooze.html',
  'snooze.js',
  'state.cjs',
  'style.css',
  'tests/smoke.cjs',
  'trayTemplate.png',
  'ui.js',
])

require('./icons.cjs')
async function build() {
  const { packager } = await import('@electron/packager')
  const [, , platform = process.platform, arch = process.arch] = process.argv
  const paths = await packager({
    dir: '.',
    platform,
    arch,
    out: 'dist',
    overwrite: true,
    name: 'Daruma',
    appBundleId: 'design.madebyramya.daruma',
    icon: platform === 'linux' ? 'icon.png' : 'dist/App',
    ignore: (file) => !runtime.has(file.replace(/\\/g, '/').replace(/^\//, '')),
    extendInfo: { LSUIElement: true },
  })
  const output = paths[0]
  fs.copyFileSync('LICENSE', path.join(output, 'Daruma-LICENSE.txt'))
  fs.copyFileSync('NOTICE.md', path.join(output, 'NOTICE.md'))
  if (platform === 'darwin') {
    // The .app can be moved to Applications without the enclosing folder.
    for (const file of ['LICENSE', 'LICENSES.chromium.html', 'Daruma-LICENSE.txt', 'NOTICE.md']) {
      fs.copyFileSync(path.join(output, file), path.join(output, 'Daruma.app/Contents/Resources', file))
    }
  }
  if (platform === 'darwin' && process.platform === 'darwin')
    require('node:child_process').execFileSync('codesign', [
      '--force',
      '--deep',
      '--sign',
      '-',
      paths[0] + '/Daruma.app',
    ])
  console.log(paths)
}
build()
