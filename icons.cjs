const { PNG } = require('pngjs')
const fs = require('node:fs')
const source = PNG.sync.read(fs.readFileSync('icon.png'))
function icon(n) {
  const png = new PNG({ width: n, height: n })
  const step = source.width / n
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let a = 0,
        r = 0,
        g = 0,
        b = 0
      for (let i = 0; i < step; i++)
        for (let j = 0; j < step; j++) {
          const index = 4 * ((y * step + i) * source.width + x * step + j)
          const alpha = source.data[index + 3]
          a += alpha
          r += source.data[index] * alpha
          g += source.data[index + 1] * alpha
          b += source.data[index + 2] * alpha
        }
      if (a) png.data.set([r / a, g / a, b / a, a / step / step], 4 * (y * n + x))
    }
  return PNG.sync.write(png)
}
fs.mkdirSync('dist', { recursive: true })
function chunk(type, data) {
  const header = Buffer.alloc(8)
  header.write(type)
  header.writeUInt32BE(data.length + 8, 4)
  return Buffer.concat([header, data])
}
const entries = ['icp4', 'icp5', 'icp6', 'ic07', 'ic08', 'ic09', 'ic10'].map((type, i) =>
  chunk(type, icon(16 << i)),
)
fs.writeFileSync('dist/App.icns', chunk('icns', Buffer.concat(entries)))
const png = icon(256)
const hdr = Buffer.from('00000100010000000000010020000000000016000000', 'hex')
hdr.writeUInt32LE(png.length, 14)
fs.writeFileSync('dist/App.ico', Buffer.concat([hdr, png]))
