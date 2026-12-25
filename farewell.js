// One unit is one percent of the doll's painted width. The overlay has no
// mouse target, and its origin follows the actual window even at screen edges.
function createFarewell(canvas, s, scale, reduced) {
  const g = canvas.getContext('2d')
  const clamp = (x) => Math.min(1, Math.max(0, x))
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  const sin = Math.sin
  function halo(x, y, r, color) {
    const light = g.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, color)
    light.addColorStop(1, 'rgba(255,87,0,0)')
    g.fillStyle = light
    g.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  function tongue(x, y, h, w, lean) {
    const ramp = g.createLinearGradient(x, y + 3, x, y - h)
    ramp.addColorStop(0, '#fff9b4')
    ramp.addColorStop(0.24, '#ffb521eb')
    ramp.addColorStop(0.59, '#ff5715c0')
    ramp.addColorStop(1, '#ff311100')
    g.fillStyle = ramp
    g.beginPath()
    g.moveTo(x - w, y + 1)
    g.bezierCurveTo(x - w * 2, y - h * 0.33, x + w + lean, y - h * 0.48, x + lean, y - h)
    g.bezierCurveTo(x + lean + w * 0.3, y - h * 0.63, x + w * 2, y - h * 0.34, x + w, y + 1)
    g.quadraticCurveTo(x, y + 6, x - w, y + 1)
    g.fill()
  }
  let n = s.seed ?? 1
  const rand = () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
  const bits = Array.from({ length: 360 }, () => ({
    x: rand() - 0.5,
    k: rand(),
    phase: rand() * 6.28,
    life: rand(),
    birth: rand(),
  }))
  const width = s.size * 0.857
  const unit = (width * scale) / 100
  const source = document.createElement('canvas')
  source.width = source.height = 384
  const ink = source.getContext('2d')
  ink.scale(384, 384)
  drawDoll(ink, s.color, 1, 1, 0)
  // Sample only opaque shell points. Detach when the moving fire front crosses each point.
  const pixels = ink.getImageData(0, 0, 384, 384).data
  function boundary(x, t) {
    return (
      106 -
      117 * clamp((t - 0.05) / 0.6) +
      sin(x * 0.15 + 9 * t) * 3.2 +
      sin(x * 0.42 - 22 * t) * 1.8 +
      sin(x * 0.87 + t * 38) +
      sin(1.7 * x) * 0.6
    )
  }
  const flakes = []
  for (let i = 0; i < 195; i++) {
    const x = rand() * 94 - 47,
      y = rand() * 90 + 4
    if (pixels[4 * (Math.floor(y * 3.84) * 384 + Math.floor((x + 50) * 3.84)) + 3] < 210) continue
    let time = 0.05
    while (time < 0.65 && boundary(x, time) > y) time += 0.001
    const birth = time * 6.9
    const floor = 99 + rand() * 1.8 - (3.8 * (1 - Math.abs(x) / 50) * time) / 0.65
    const gravity = 420 + rand() * 350
    const flight = Math.sqrt((2 * (floor - y)) / gravity)
    const vx = (rand() - 0.5) * 24
    flakes.push({
      x,
      y,
      birth,
      floor,
      flight,
      vx,
      phase: rand() * 6.28,
      size: 0.54 + rand() ** 2 * 1.35,
      life: 0.38 + rand() * 1.1,
      wind: rand(),
      hot: rand() > 0.42,
    })
  }
  return function drawAt(elapsed) {
    const t = clamp(elapsed / (reduced ? 0.9 : 6.9))
    const cooling = clamp((elapsed - 4.4) / 4.05)
    g.resetTransform()
    g.clearRect(0, 0, canvas.width, canvas.height)
    g.translate((s.x + s.size / 2) * scale, (s.y + s.size * 0.0715) * scale)
    g.scale(unit, unit)
    if (reduced) {
      g.globalAlpha = 1 - smooth(t)
      g.drawImage(source, -50, 0, 100, 100)
    } else {
      // A slow ignition at the base, followed by a rolling, uneven fire line.
      const p = clamp((t - 0.05) / 0.6)
      const level = 106 - 117 * p
      const edge = (x) => boundary(x, t)
      const heat = smooth(t * 8) * smooth((0.7 - t) * 8)
      g.globalAlpha = 1
      halo(0, Math.max(18, level - 7), 86, 'rgba(255,100,12,' + heat * 0.43 + ')')
      if (p < 1) {
        g.save()
        g.beginPath()
        g.moveTo(-51, -1)
        for (let i = -51; i <= 51; i++) g.lineTo(i, edge(i))
        g.lineTo(51, -1)
        g.clip()
        g.drawImage(source, -50, 0, 100, 100)
        g.restore()
      }
      // Gravity carries each fragment to its own landing point; its glow fades to charcoal.
      for (const b of flakes) {
        const age = elapsed - b.birth
        if (age < 0) continue
        const grounded = age - b.flight
        const fall = clamp(age / b.flight)
        const bounce = clamp(grounded / 0.14)
        const gust = smooth((cooling - 0.31 - 0.26 * b.wind) / 0.42)
        const x =
          b.x +
          b.vx * (fall * b.flight + 0.09 * bounce) +
          1.15 * sin(b.phase + fall * 6) * sin(fall * Math.PI) +
          gust * gust * (70 * b.wind - 22)
        const y =
          b.y +
          (b.floor - b.y) * fall * fall -
          1.42 * sin(bounce * Math.PI) -
          gust * (9 + 25 * b.wind)
        const glow = b.hot ? 1 - smooth(grounded / b.life) : 0.46 * (1 - smooth(age / 0.38))
        const size = b.size
        g.globalAlpha = (1 - gust) * smooth(age / 0.045)
        if (glow > 0.02) halo(x, y, size * (3 + 3 * glow), 'rgba(255,87,7,' + 0.54 * glow + ')')
        g.save()
        g.translate(x, y)
        g.rotate(b.phase + fall * 7 + bounce * 0.85 + gust * 3)
        g.fillStyle = b.wind > 0.6 ? '#aa9684' : '#665651'
        g.beginPath()
        g.moveTo(-size, -size * 0.22)
        g.lineTo(size * 0.27, -size * 0.69)
        g.lineTo(size, 0.13 * size)
        g.lineTo(-0.53 * size, 0.52 * size)
        g.closePath()
        g.fill()
        g.globalAlpha *= glow
        g.fillStyle = grounded < 0 ? '#ffc36a' : grounded < 0.12 ? '#fff39c' : '#ff6119'
        g.fill()
        g.restore()
      }
      g.globalAlpha = 1
      if (heat > 0) {
        const span = 44 * Math.sqrt(clamp(1 - ((level - 58) / 57) ** 2))
        g.globalCompositeOperation = 'lighter'
        for (let i = 0; i < 27; i++) {
          const x = span * (i / 13 - 1),
            y = edge(x)
          const flicker = sin(t * 57 + i * 2.7) * 0.5 + sin(t * 83 + i * 0.5) * 0.24
          const h = Math.max(2, heat * (30 + 21 * flicker + 12 * sin(i * 3 + t * 26)))
          g.globalAlpha = heat * 0.53
          halo(x, y - 2, 12, '#ff712e9c')
          tongue(x, y, h, 3.8 + flicker, 9 * sin(t * 31 + i * 0.73))
        }
        g.globalCompositeOperation = 'source-over'
      }
      // Each ember has an independent launch time, upward velocity and drift.
      for (const b of bits) {
        const born = 0.06 + 0.57 * b.birth
        const a = (t - born) / (0.16 + 0.27 * b.life)
        if (a <= 0 || a >= 1) continue
        const x = b.x * (54 + 55 * a) + a * (sin(b.phase + a * 5) * 22 + 12)
        const y = 98 - 95 * b.birth - (160 * a - 45 * a * a) * (b.k + 0.48)
        const r = (0.45 + 1.1 * b.life) * (1 - a * 0.62)
        g.globalAlpha = Math.sin(a * Math.PI) ** 0.5 * smooth((1 - t) * 8)
        if (b.k > 0.38) halo(x, y, r * 5, '#ff8a22bc')
        g.fillStyle =
          b.k < 0.15 ? '#645956' : a < 0.45 ? '#fffac4' : a < 0.76 ? '#ffb533' : '#ff6119'
        g.beginPath()
        g.ellipse(x, y, r * 0.56, r * 1.6, sin(b.phase + t * 21) * 0.45, 0, Math.PI * 2)
        g.fill()
      }
      // The final gilded flakes lift from the last point of the crown.
      for (const b of bits.slice(0, 74)) {
        const u = (elapsed - 4.04 - 0.29 * b.birth) / (0.65 + 1.16 * b.life)
        if (u <= 0 || u >= 1) continue
        const x = sin(b.phase) * (9 + u * 85 * (0.44 + b.k)) + u * u * 14
        const y = 2 - u * (55 + 99 * b.k) + 38 * u * u
        g.globalAlpha = smooth(u * 9) * (1 - smooth(u)) * (0.8 + 0.2 * sin(20 * u + b.phase))
        halo(x, y, 5, '#ffb22388')
        g.fillStyle = u < 0.45 ? '#fff5b4' : '#ffb84d'
        g.beginPath()
        g.ellipse(x, y, 0.48 + 0.38 * b.birth, 1.35 + b.life, sin(b.phase + u * 3), 0, 2 * Math.PI)
        g.fill()
      }
      const smokeTime = clamp((elapsed - 3.75) / 4.45)
      // Cooling smoke rises after the last flame.
      for (let i = 0; i < 24; i++) {
        const u = (smokeTime - i * 0.019) / 0.55
        if (u < 0 || u >= 1) continue
        const x = sin(u * 9 + i * 0.12) * 9 + u * 26 + sin(i * 7) * 4,
          y = 95 - u * 136
        const r = 6 + u * 23
        const fog = g.createRadialGradient(x, y, 0, x, y, r)
        fog.addColorStop(0, '#afa399')
        fog.addColorStop(1, '#a4948100')
        g.globalAlpha = 0.046 * sin(u * Math.PI) * smooth((1 - smokeTime) * 8)
        g.fillStyle = fog
        g.fillRect(x - r, y - r, r * 2, r * 2)
      }
    }
    g.globalAlpha = 1
    return elapsed < (reduced ? 0.9 : 8.45)
  }
}
