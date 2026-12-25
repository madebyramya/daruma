function duration(s) {
  if (!s.started || !s.finished) return 'You reached your goal.'
  const days = Math.max(0, Math.floor((s.finished - s.started) / 86400000))
  if (!days) return 'You reached your goal in less than a day.'
  return 'You carried this intention for ' + days + (days === 1 ? ' day.' : ' days.')
}
function keepsake(s) {
  const c = document.createElement('canvas')
  c.width = 1284
  c.height = 1500
  const g = c.getContext('2d')
  g.scale(3, 3)
  g.fillStyle = '#fffaef'
  g.fillRect(0, 0, 428, 500)
  g.drawImage($('#lake'), 0, 0, 428, 256)
  g.save()
  g.fillStyle = '#421c1380'
  g.beginPath()
  g.ellipse(214, 234, 80, 4, 0, 0, 2 * Math.PI)
  g.fill()
  g.translate(114, 38)
  g.scale(200, 200)
  drawDoll(g, s.color, 1, 1, 0)
  g.restore()
  g.textAlign = 'center'
  g.fillStyle = '#ad3827'
  g.font = '600 12px sans-serif'
  g.fillText('DARUMA', 214, 292)
  g.fillStyle = '#35241f'
  const lines = []
  let line = ''
  g.font = '24px Georgia, serif'
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(
    s.goal,
  )) {
    if (g.measureText(line + segment).width > 354 && line) {
      lines.push(line.trim())
      line = ''
    }
    for (const ch of segment) {
      if (g.measureText(line + ch).width > 354) {
        lines.push(line.trim())
        line = ''
      }
      line += ch
    }
  }
  if (line.trim()) lines.push(line.trim())
  const height = Math.min(30, 116 / lines.length)
  g.font = Math.min(24, height * 0.87) + 'px Georgia,serif'
  lines.forEach((v, i) => g.fillText(v, 214, 368 + (i - (lines.length - 1) / 2) * height, 354))
  g.fillStyle = '#755f4e'
  g.font = '14px sans-serif'
  g.fillText(duration(s), 214, 448, 364)
  if (s.finished)
    g.fillText(new Date(s.finished).toLocaleDateString(undefined, { dateStyle: 'long' }), 214, 472)
  return c.toDataURL('image/png').split(',')[1]
}
function physics(el) {
  const image = el.querySelector('canvas')
  let angle = 0,
    velocity = 0,
    target = 0,
    last = 0,
    frame = 0,
    push = 0,
    holding = false
  function step(now) {
    const dt = Math.max(0.001, Math.min(0.032, (now - last) / 1000))
    last = now
    velocity += (-240 * (angle - target) - 10 * velocity) * dt
    angle = Math.max(-11, Math.min(11, angle + velocity * dt))
    target *= Math.exp(-dt * 10)
    push += ((holding ? 1 : 0) - push) * (1 - Math.exp(-dt * 26))
    image.style.transform =
      'rotate(' + angle + 'deg) scale(' + (1 + 0.045 * push) + ',' + (1 - 0.075 * push) + ')'
    if (
      Math.abs(velocity) + Math.abs(angle) + Math.abs(target) + Math.abs(push - Number(holding)) >
      0.008
    )
      frame = requestAnimationFrame(step)
    else frame = 0
  }
  function kick() {
    if (!frame && !reduced.matches) {
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
  }
  return {
    press() {
      holding = true
      push = 0.65
      kick()
    },
    lean(speed) {
      holding = false
      target = Math.max(-10, Math.min(10, -speed * 12))
      kick()
    },
    release(dragged) {
      holding = false
      target = 0
      velocity = dragged ? (angle > 0 ? -115 : 115) : 32
      kick()
    },
  }
}
