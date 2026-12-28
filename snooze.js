let seed
const look = { x: 0, y: 0 }
desktop.listen(({ start, end, state, returning }) => {
  seed = state.seed ?? 1
  const c = document.querySelector('canvas')
  const ratio = Math.min(2, devicePixelRatio)
  c.width = innerWidth * ratio
  c.height = innerHeight * ratio
  const g = c.getContext('2d')
  shellFor(state.color)
  const begin = performance.now()
  function draw(now) {
    const t = (now - begin) / 760
    const pose = snoozePose(returning ? 1 - t : t, start, end)
    g.resetTransform()
    g.clearRect(0, 0, c.width, c.height)
    g.scale(ratio, ratio)
    g.translate(pose.x, pose.y)
    g.rotate(pose.angle)
    g.scale(pose.size, pose.size)
    g.translate(-0.5, -0.5)
    g.globalAlpha = pose.opacity
    drawDoll(g, state.color, 1, Number(state.done), 0)
    if (t < 1) requestAnimationFrame(draw)
    else desktop.send('landed')
  }
  draw(begin)
  desktop.send('ready')
})
