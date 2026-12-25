const colors = {
  Vermilion: '#df2818',
  Jade: '#16886d',
  Marigold: '#cc7611',
  Indigo: '#3657bb',
  Iris: '#9955c2',
  Sakura: '#d94e7c',
}
// Change just the red lacquer. Retain the variations in light, raw paper and metal.
function pigment(r, g, b, name) {
  const target = parseInt(colors[name].slice(1), 16)
  const amount = Math.max(0, Math.min(1, (r - g - 15) / 25, (b - g + 65) / 30))
  const highlight = Math.min(g, b)
  return [r, g, b].map((v, i) => {
    const channel = (target >> (16 - 8 * i)) & 255
    return v + amount * (highlight + ((r - highlight) * channel) / 225 - v)
  })
}
if (typeof module !== 'undefined') module.exports = { colors, pigment }
