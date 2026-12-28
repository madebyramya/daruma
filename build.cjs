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
  'privacy.html',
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
  const store = platform === 'mas'
  const paths = await packager({
    dir: '.',
    platform,
    arch,
    out: store ? 'dist/mac-store' :
      process.env.DARUMA_MAC_RELEASE === '1' && platform === 'darwin' ? 'dist/mac-release' : 'dist',
    overwrite: true,
    name: 'Daruma',
    appBundleId: 'design.madebyramya.daruma',
    ...(store && {
      appCategoryType: 'public.app-category.productivity',
      appCopyright: '© 2026 Ramya Thalmann',
      buildVersion: process.env.DARUMA_STORE_BUILD || '3',
      osxSign: false,
    }),
    icon: platform === 'linux' ? 'icon.png' : 'dist/App',
    ignore: (file) => !runtime.has(file.replace(/\\/g, '/').replace(/^\//, '')),
    extendInfo: { LSUIElement: true },
  })
  const output = paths[0]
  fs.copyFileSync('LICENSE', path.join(output, 'Daruma-LICENSE.txt'))
  fs.copyFileSync('NOTICE.md', path.join(output, 'NOTICE.md'))
  if (platform === 'darwin' || store) {
    // The .app can be moved to Applications without the enclosing folder.
    for (const file of ['LICENSE', 'LICENSES.chromium.html', 'Daruma-LICENSE.txt', 'NOTICE.md']) {
      fs.copyFileSync(path.join(output, file), path.join(output, 'Daruma.app/Contents/Resources', file))
    }
  }
  if (store) {
    // The Store edition only uses local assets and the system save panel.
    const info = path.join(output, 'Daruma.app/Contents/Info.plist')
    const run = require('node:child_process').execFileSync
    const keys = JSON.parse(run('plutil', ['-convert', 'json', '-o', '-', info]))
    for (const key of Object.keys(keys)) {
      if (/^NS(AudioCapture|BluetoothAlways|BluetoothPeripheral|Camera|Microphone)UsageDescription$/.test(key)
        || key === 'NSAppTransportSecurity') run('plutil', ['-remove', key, info])
    }
  }
  if (platform === 'darwin' && process.env.DARUMA_MAC_RELEASE === '1') {
    if (process.platform !== 'darwin' || !process.env.DARUMA_SIGN_ID)
      throw new Error('Mac releases require a Developer ID Application identity on macOS')
    const { sign } = await import('@electron/osx-sign')
    await sign({
      app: path.resolve(output, 'Daruma.app'),
      identity: process.env.DARUMA_SIGN_ID,
      platform: 'darwin',
      type: 'distribution',
      // These resources are sealed by their enclosing bundle, not executable code.
      ignore: [/\.(pak|nib|dat|bin|asar|icns)$/i],
      batchCodesignCalls: true,
      preAutoEntitlements: false,
      preEmbedProvisioningProfile: false,
      optionsForFile: () => ({
        hardenedRuntime: true,
        entitlements: ['com.apple.security.cs.allow-jit'],
      }),
    })
  } else if (platform === 'darwin' && process.platform === 'darwin')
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
