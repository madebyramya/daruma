const { colors } = require('./doll')
const sizes = [84, 112, 148, 192]
function valid(s) {
  return (
    !!s &&
    typeof s.goal === 'string' &&
    !!s.goal.trim() &&
    s.goal.length <= 100 &&
    Object.hasOwn(colors, s.color) &&
    typeof s.done === 'boolean' &&
    (!s.size || sizes.includes(s.size)) &&
    (s.seed === undefined || Number.isSafeInteger(s.seed)) &&
    ['started', 'finished'].every((k) => s[k] === undefined || Number.isFinite(s[k])) &&
    (!s.position || ['x', 'y'].every((k) => Number.isSafeInteger(s.position[k])))
  )
}
function change(current, action, data) {
  if (action === 'start' && !current && typeof data?.goal === 'string') {
    const s = {
      goal: data.goal.trim(),
      color: data.color,
      done: false,
      started: Date.now(),
      seed: data.seed ?? 1,
      ...(data.position ? { position: data.position } : {}),
    }
    if (valid(s)) return s
  }
  if (action === 'finish' && current && !current.done)
    return { ...current, done: true, finished: Date.now() }
  if (action === 'burn' && current?.done) return null
  if (action === 'resize' && current && sizes.includes(data)) return { ...current, size: data }
  if (action === 'move' && current && data && valid({ ...current, position: data }))
    return { ...current, position: data }
  throw Error('Invalid Daruma transition')
}
function fit(p, area, size) {
  const maxX = area.x + area.width - size,
    maxY = area.y + area.height - size
  return {
    x: Math.max(area.x, Math.min(p?.x ?? maxX - 24, maxX)),
    y: Math.max(area.y, Math.min(p?.y ?? maxY - 24, maxY)),
  }
}
module.exports = { valid, change, fit, sizes }

// Fill the bottom row from the right, skipping manually placed dolls.
function availableSpot(area, size, occupied) {
  const first = fit(null, area, size)
  for (let y = first.y; y >= area.y; y -= size + 8)
    for (let x = first.x; x >= area.x; x -= size + 8) {
      if (
        occupied.every(
          (b) => x + size <= b.x || b.x + b.width <= x || y + size <= b.y || b.y + b.height <= y,
        )
      )
        return { x, y }
    }
  return first
}
module.exports.availableSpot = availableSpot
