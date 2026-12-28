const colors = {
  Vermilion: '#df2818',
  Jade: '#16886d',
  Marigold: '#cc7611',
  Indigo: '#3657bb',
  Iris: '#9955c2',
  Sakura: '#d94e7c',
}
// Change just the red lacquer. Retain the variations in light, raw paper and metal.
function lacquer(name) {
  const target = parseInt(colors[name].slice(1), 16)
  const red = target >> 16, green = (target >> 8) & 255, blue = target & 255
  // Reuse the same color and pixel buffer for the whole shell.
  return (pixels, i) => {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
    const amount = Math.max(0, Math.min(1, (r - g - 15) / 25, (b - g + 65) / 30))
    const highlight = Math.min(g, b)
    const shade = r - highlight
    pixels[i] = r + amount * (highlight + (shade * red) / 225 - r)
    pixels[i + 1] = g + amount * (highlight + (shade * green) / 225 - g)
    pixels[i + 2] = b + amount * (highlight + (shade * blue) / 225 - b)
  }
}
function pigment(r, g, b, name) {
  const rgb = [r, g, b]
  lacquer(name)(rgb, 0)
  return rgb
}
if (typeof module !== 'undefined') module.exports = { colors, pigment }
