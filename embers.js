const canvas = document.querySelector('canvas')
const look = { x: 0, y: 0 }
let seed
desktop.listen((s) => {
  seed = s.seed ?? 1
  const scale = devicePixelRatio
  canvas.width = innerWidth * scale
  canvas.height = innerHeight * scale
  const drawAt = createFarewell(
    canvas,
    s,
    scale,
    matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const start = performance.now()
  function frame(now) {
    if (drawAt((now - start) / 1000)) requestAnimationFrame(frame)
    else desktop.send('ended')
  }
  requestAnimationFrame(frame)
})
