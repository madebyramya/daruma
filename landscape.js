const shells = new Map()
function shellFor(name) {
  if (shells.has(name)) return shells.get(name)
  const source = document.getElementById('shell')
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')
  g.imageSmoothingQuality = 'high'
  g.drawImage(source, 0, 0, 512, 512)
  if (name !== 'Vermilion') {
    const image = g.getImageData(0, 0, 512, 512),
      d = image.data
    for (let i = 0; i < d.length; i += 4) {
      const x = (i / 4) % 512,
        y = Math.floor(i / 2048)
      if (y > 206 && y < 269 && Math.abs(x - 256) < 48) continue
      if (!d[i + 3] || d[i] - d[i + 1] < 16 || d[i + 1] - d[i + 2] >= 65) continue
      d.set(pigment(d[i], d[i + 1], d[i + 2], name), i)
    }
    g.putImageData(image, 0, 0)
  }
  ornament(g, seed)
  shells.set(name, c)
  return c
}
function ink(g, x, y, progress, lid) {
  if (!progress) return
  g.save()
  const attention = Math.min(1, Math.hypot(look.x, look.y))
  g.translate(x + look.x * 47, y + look.y * 42 + ((seed % 13) - 6) * (1 - attention))
  const pupil = 1 - 0.23 * attention
  g.scale(pupil, pupil * (1 - 0.94 * lid))
  const gradient = g.createRadialGradient(-34, -38, 3, 7, 9, 83)
  gradient.addColorStop(0, '#493528')
  gradient.addColorStop(0.68, '#201711')
  gradient.addColorStop(1, '#130f0a')
  g.beginPath()
  for (let i = 0; i < 160; i++) {
    const a = (Math.PI * i) / 80,
      r = 83 + (seed % 8) + 1.4 * Math.cos(5 * a) + Math.sin(13 * a) + Math.sin(37 * a) * 0.75
    g.lineTo(r * Math.cos(a), r * Math.sin(a) * 1.03)
  }
  g.closePath()
  g.clip()
  g.fillStyle = gradient
  // The ink edge sweeps diagonally across the paper.
  g.beginPath()
  for (let i = -100; i <= 100; i++)
    g.lineTo(i, 258 * progress - 129 - i * 0.29 + Math.sin(i * 0.26) * 3 + Math.sin(i * 1.7))
  g.lineTo(101, -130)
  g.lineTo(-101, -130)
  g.fill()
  if (progress > 0.58) {
    g.fillStyle = '#fffae9'
    g.globalAlpha = Math.min(1, (progress - 0.58) * 3)
    g.beginPath()
    g.ellipse(-31, -35, 16, 19, 0.61, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()
}
// The doll's own left eye is on the viewer's right.
function drawDoll(g, name, first, second, lid) {
  g.save()
  g.scale(1 / 1254, 1 / 1254)
  g.drawImage(shellFor(name), 0, 0, 1254, 1254)
  ink(g, 428, 451, second, lid)
  ink(g, 836, 451, first, lid)
  g.restore()
}
// A repeatable set of lacquer marks for this particular goal.
function ornament(g, seed) {
  let n = seed
  const rand = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
  g.save()
  g.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 2700; i++) {
    const x = rand() * 512,
      y = rand() * 512
    g.fillStyle = rand() < 0.5 ? '#39140222' : '#fff5d92c'
    g.fillRect(x, y, rand() * 2, 0.8)
  }
  const height = rand() * 18,
    lift = rand() * 16,
    count = 2 + Math.floor(rand() * 3)
  for (const sign of [-1, 1]) {
    g.save()
    g.translate(256, 0)
    g.scale(sign, 1)
    // Tapered sumi strokes over the brow.
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#241910e6'
      g.beginPath()
      g.moveTo(14 + i * 4, 144 - i * 3)
      g.quadraticCurveTo(45, 76 - lift + i * 5, 116 + i * 6, 76 + height)
      g.quadraticCurveTo(52, 68 - lift + i * 7, 14 + i * 4, 144 - i * 3)
      g.fill()
    }
    for (let i = 0; i < count; i++) {
      const x = 91 + 24 * i,
        y = 428 - 10 * i + height
      g.fillStyle = '#ffd576'
      g.beginPath()
      g.moveTo(x, y - 6)
      g.lineTo(x + 3, y)
      g.lineTo(x, y + 6)
      g.lineTo(x - 3, y)
      g.fill()
    }
    for (let i = 0; i < 145; i++) {
      const x = rand() * 175,
        y = rand() * 36 + 30 + x * 0.22
      if (y > 70) continue
      g.fillStyle = rand() < 0.4 ? '#fff5aeac' : '#f9be49af'
      g.fillRect(x, y, rand() * 3, rand() * 2)
    }
    g.restore()
  }
  g.restore()
}
function brush(g, second, t) {
  if (t <= 0 || t >= 1) return
  const p = Math.max(0, Math.min(1, (t - 0.2) / 0.58))
  const lift = Math.max(0, 1 - t / 0.2, (t - 0.78) / 0.22)
  g.save()
  g.globalAlpha = Math.min(1, (1 - lift) * 2)
  g.translate(
    (second ? 91 : 123.7) + Math.sin(p * Math.PI * 3) * 4 + lift * 21,
    45 + 17 * p - lift * 19,
  )
  g.rotate(0.8 + 0.12 * Math.sin(p * 8))
  g.shadowColor = '#220c0655'
  g.shadowBlur = 6
  g.shadowOffsetY = 5
  const shaft = g.createLinearGradient(-3, 0, 3, 0)
  ;['#502410', '#d18e44', '#f4bd65', '#985026', '#492316'].forEach((v, i) =>
    shaft.addColorStop(i / 4, v),
  )
  g.fillStyle = shaft
  g.fillRect(-2.6, -95, 5.2, 78)
  g.shadowColor = 'transparent'
  g.fillStyle = '#201816'
  g.fillRect(-3, -25, 6, 9)
  g.fillStyle = '#f9c96f'
  g.fillRect(-3, -24, 6, 0.7)
  g.fillRect(-3, -18, 6, 0.7)
  const tip = g.createLinearGradient(0, -16, 0, 0)
  tip.addColorStop(0, '#ead2a3')
  tip.addColorStop(0.4, '#79543f')
  tip.addColorStop(0.65, '#201711')
  g.fillStyle = tip
  g.beginPath()
  g.moveTo(-2.8, -16)
  g.bezierCurveTo(-6, -5, -1, -5, 0, 1)
  g.bezierCurveTo(5, -5, 5, -11, 2.8, -16)
  g.fill()
  g.restore()
}
