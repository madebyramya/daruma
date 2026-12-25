// The same arc drives the menu-bar flight and the website's Snooze demo.
function snoozePose(t, start, end) {
  const u = Math.min(1, Math.max(0, t))
  const travel = u * u * (2 - u)
  const lift = Math.sin(Math.PI * travel)
  const dx = end.x - start.x
  const dy = end.y - start.y
  const size = start.size * (1 - 0.94 * travel ** 1.4)
  return {
    x: start.x + dx * travel,
    y:
      start.y +
      dy * travel -
      Math.min(90, Math.abs(dx) * 0.16 + Math.abs(dy) * 0.08, Math.abs(dy) * 0.22) * lift,
    size,
    angle: Math.sign(dx) * lift * 0.25,
    opacity: Math.min(1, (1 - u) * 8),
  }
}
