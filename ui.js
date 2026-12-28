const $ = (s) => document.querySelector(s)
const widget = location.hash === '#doll'
document.body.classList.toggle('widget', widget)
const canvas = $(widget ? '#companion canvas' : '#scene'),
  ctx = canvas.getContext('2d')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
window.addEventListener('load', () => render())
let seed = Math.floor(Math.random() * 2147483647),
  current,
  stroke = 0
const look = { x: 0, y: 0 }
let color = 'Vermilion',
  first = 0,
  second = 0,
  blink = 0,
  mode = 'setup',
  motion = 0,
  busy = false
function render(t = 0) {
  // The hidden desktop window must never paint the setup form's default red.
  if (widget && !current) return
  if (!$('#shell').naturalWidth || !$('#lake').naturalWidth) return
  ctx.resetTransform()
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.imageSmoothingQuality = 'high'
  if (widget) {
    ctx.scale(canvas.width, canvas.height)
    drawDoll(ctx, color, first, second, blink)
    return
  }
  ctx.scale(4, 4)
  ctx.drawImage($('#lake'), 0, 0, 214, 128)
  ctx.save()
  const shadow = ctx.createRadialGradient(107, 117, 1, 107, 117, 46)
  shadow.addColorStop(0, '#351405c0')
  shadow.addColorStop(1, '#35140500')
  ctx.fillStyle = shadow
  ctx.beginPath()
  ctx.ellipse(107, 117, 43, 2.4, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.translate(57, 19)
  ctx.scale(100, 100)
  drawDoll(ctx, color, first, second, blink)
  ctx.restore()
  if (stroke && !reduced.matches) brush(ctx, mode === 'celebrate', stroke)
  if (mode === 'celebrate' && t > 0.7 && !reduced.matches) {
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4,
        r = 40 + (t - 0.7) * 3 * (23 + (i % 24))
      ctx.fillStyle = ['#fff5cb', '#e24e21', '#ffa424'][i % 3]
      ctx.fillRect(
        Math.round(107 + Math.cos(a) * r),
        Math.round(66 + Math.sin(a) * r + t * t * 22),
        2,
        3,
      )
    }
  }
}
function animate(ms, fn) {
  const id = ++motion,
    start = performance.now()
  return new Promise((resolve) => {
    function frame(now) {
      if (id !== motion) return resolve()
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / ms))
      fn(t)
      render(t)
      if (t === 1) resolve()
      else requestAnimationFrame(frame)
    }
    frame(start)
  })
}
function idle() {
  setTimeout(
    () => {
      if (
        !document.hidden &&
        first === 1 &&
        (stroke === 0 || stroke === 1) &&
        !busy &&
        !reduced.matches
      )
        animate(180, (t) => (blink = Math.sin(Math.PI * t)))
      idle()
    },
    5500 + Math.random() * 8000,
  )
}
idle()
// Measure the actual glyphs. A 100-character goal can occupy very different
// amounts of space depending on script, fallback font and word boundaries.
function fitGoal(element, text, largest) {
  element.textContent = text
  element.scrollTop = 0
  for (let px = largest; px >= 12; px--) {
    element.style.fontSize = px + 'px'
    element.style.lineHeight = Math.round(px * 1.2) + 'px'
    if (element.scrollHeight <= element.clientHeight) break
  }
}
function details(s) {
  current = s
  $('#settings').hidden = false
  $('#close').hidden = false
  $('#action').hidden = false
  $('#save').hidden = !s.done
  $('#save').textContent = 'Save keepsake'
  mode = s.done ? 'done' : 'active'
  $('form').hidden = true
  $('#details').hidden = false
  $('h1').textContent = s.done ? 'You did it!' : 'Your intention'
  $('#hint').hidden = !s.done
  $('#hint').textContent = s.done ? 'Burning your Daruma will clear this goal.' : ''
  fitGoal($('#goal'), s.goal, 22)
  $('#action').textContent = s.done ? 'Burn Daruma' : 'I reached my goal'
  $('#action').disabled = false
  $('#action').blur()
}
desktop.listen((s) => {
  if (!s) return
  busy = false
  motion++
  blink = 0
  if (seed !== s.seed) {
    seed = s.seed ?? 1
    shells.clear()
  }
  current = s
  stroke = 0
  if (widget) $('#companion').setAttribute('aria-label', s.goal)
  color = s.color
  first = 1
  second = Number(s.done)
  if (!widget) details(s)
  render()
})
if (widget) {
  const el = $('#companion')
  let down, moved, previous, openTimer
  const body = physics(el)
  canvas.width = canvas.height = 352
  let gazeFrame = 0,
    returnTimer
  const target = { x: 0, y: 0 }
  function follow() {
    const dx = target.x - look.x,
      dy = target.y - look.y
    if (Math.hypot(dx, dy) < 0.005) {
      Object.assign(look, target)
      gazeFrame = 0
    } else {
      look.x += dx * 0.25
      look.y += dy * 0.25
      gazeFrame = requestAnimationFrame(follow)
    }
    render()
  }
  function aim(x, y) {
    target.x = x
    target.y = y
    if (!gazeFrame) gazeFrame = requestAnimationFrame(follow)
  }
  desktop.glance((direction) => {
    if (down || reduced.matches || document.hidden) return
    clearTimeout(returnTimer)
    aim(direction.x, direction.y)
    if (!direction.follow) returnTimer = setTimeout(() => aim(0, 0), 1050)
  })
  reduced.addEventListener('change', () => aim(0, 0))
  el.onpointerenter = () => desktop.send('enter')
  el.onpointerleave = () => desktop.send('leave')
  el.onpointerdown = (e) => {
    if (e.button !== 0) return
    clearTimeout(openTimer)
    aim(0, 0)
    down = [e.screenX, e.screenY]
    moved = false
    previous = [e.screenX, e.timeStamp]
    body.press()
    el.setPointerCapture(e.pointerId)
    desktop.send('down')
  }
  el.onpointermove = (e) => {
    if (!down) return
    if (Math.hypot(e.screenX - down[0], e.screenY - down[1]) >= 4) moved = true
    if (moved) {
      body.lean((e.screenX - previous[0]) / Math.max(4, e.timeStamp - previous[1]))
      previous = [e.screenX, e.timeStamp]
      desktop.send('drag')
    }
  }
  el.onpointerup =
    el.onpointercancel =
    el.onlostpointercapture =
      (e) => {
        if (!down) return
        body.release(moved)
        down = null
        if (moved) desktop.send('up')
        else {
          desktop.send('cancel')
          if (e.type === 'pointerup')
            openTimer = setTimeout(() => desktop.send('open'), reduced.matches ? 0 : 140)
        }
      }
  el.onclick = (e) => {
    if (e.detail === 0) desktop.send('open')
  }
  el.oncontextmenu = () => desktop.send('menu')
} else {
  const input = $('input')
  let painting = Promise.resolve()
  function choose(name) {
    color = name
    $('#name').textContent = name
    for (const b of $('#palette').children) b.setAttribute('aria-pressed', b.title === name)
    render()
  }
  for (const [name, shades] of Object.entries(colors)) {
    const b = document.createElement('button')
    b.type = 'button'
    b.title = name
    b.setAttribute('aria-label', name)
    b.style.setProperty('--color', shades)
    b.onclick = () => choose(name)
    $('#palette').append(b)
  }
  choose(color)
  input.focus()
  let pauseTimer,
    composing = false
  function paint() {
    clearTimeout(pauseTimer)
    if (!input.value.trim() || stroke > 0) return
    blink = 0
    painting = animate(1050, (t) => {
      stroke = t
      first = Math.max(0, Math.min(1, (t - 0.2) / 0.58))
    })
  }
  function schedulePaint() {
    clearTimeout(pauseTimer)
    const empty = !input.value.trim()
    $('form .primary').disabled = empty || composing
    if (empty) {
      motion++
      stroke = first = blink = 0
      render()
    } else if (!composing && stroke === 0) {
      pauseTimer = setTimeout(paint, 1000)
    }
  }
  input.oninput = schedulePaint
  input.oncompositionstart = () => {
    composing = true
    schedulePaint()
  }
  input.oncompositionend = () => {
    composing = false
    schedulePaint()
  }
  const close = () => {
    clearTimeout(pauseTimer)
    desktop.send('close')
  }
  $('#settings').onclick = () => desktop.send('settings')
  $('#close').onclick = close
  document.onkeydown = (e) => {
    if (e.key === 'Escape') close()
  }
  $('#save').onclick = async () => {
    if (busy || !current?.done) return
    busy = true
    try {
      if (await desktop.send('keepsake', keepsake(current))) $('#save').textContent = 'Saved ✓'
    } catch {
      $('small').textContent = 'Could not save your image. Try another location.'
    } finally {
      busy = false
    }
  }
  async function commit(action) {
    if (busy) return
    busy = true
    if (action === 'start') {
      paint()
      input.disabled = true
      await painting
      input.disabled = false
    }
    motion++
    stroke = 0
    blink = 0
    $('small').textContent = ''
    try {
      const s = await desktop.send(action, {
        goal: input.value,
        color,
        seed,
      })
      if (action === 'finish') {
        $('#action').disabled = true
        mode = 'celebrate'
        await animate(1390, (t) => {
          stroke = Math.min(1, t * 1.25)
          second = Math.max(0, Math.min(1, (stroke - 0.2) / 0.58))
        })
        details(s)
        render()
      }
      if (action === 'burn') return
    } catch {
      $('small').textContent = 'Could not save your goal. Please try again.'
    }
    busy = false
  }
  $('form').onsubmit = (e) => {
    e.preventDefault()
    if (!composing && input.value.trim()) commit('start')
  }
  $('#action').onclick = (e) => {
    if (busy || e.detail > 1) return
    if (mode === 'active') commit('finish')
    else if (mode === 'done') commit('burn')
  }
}
