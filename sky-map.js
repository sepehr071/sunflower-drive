export const width = 4096, height = 480
const scale = width / (2 * Math.PI)
const sunX = Math.atan(0.46) * scale
const sunY = Math.atan(0.265 / Math.hypot(1, 0.46)) * scale

const clamp = x => Math.max(0, Math.min(1, x))
const mix = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

// Twist the cloud bands and their brush direction together.
function clouds(x, y) {
  const cell = Math.round((x + 176) / 512)
  const dx = x + 176 - 512 * cell
  const dy = y - 141 - 30 * Math.sin(cell * Math.PI / 2)
  const turn = (cell % 2 ? -8 : 10) * Math.exp(-(dx * dx + dy * dy) / 7900)
  const u = x + dx * (Math.cos(turn) - 1) - dy * Math.sin(turn)
  const v = y + dy * (Math.cos(turn) - 1) + dx * Math.sin(turn)
  const band = v - 25 * Math.sin(u * 8 / scale) - 9 * Math.sin(u * 22 / scale)
  const size = 17 + 14 * Math.cos(u * 7 / scale + 2.4) + 6 * Math.cos(u * 40 / scale)
  const main = (size - Math.abs(band - 132)) / 17
  const wisp = (7 - Math.abs(band - 57)) / 12
  return { band, light: clamp(0.5 + Math.max(main, wisp)) }
}

export function paintSky() {
  const pixels = new Uint8ClampedArray(width * height * 4)
  let seed = 41
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const colors = Array.from({ length: height }, (_, y) => y < 50
    ? mix([114,159,194], [37,113,168], y / 50)
    : mix([37,113,168], [11,21,82], clamp((y - 50) / 285) ** 0.7))
  const rows = new Uint32Array(pixels.buffer)
  for (let y = 0; y < height; y++) {
    const [r, g, b] = colors[y]
    rows.fill(0xff000000 | b << 16 | g << 8 | r, y * width, (y + 1) * width)
  }

  function stroke(x, y, angle, length, radius, color, opacity) {
    const c = Math.cos(angle), s = Math.sin(angle)
    // Fill each elliptical dab in horizontal spans, wrapping at the panorama seam.
    const h = Math.sqrt((length * s) ** 2 + (radius * c) ** 2)
    const skew = (length ** 2 - radius ** 2) * c * s / (h * h)
    const value = 35 * random() - 18
    for (let j = Math.max(0, Math.ceil(y - h)); j <= Math.min(height - 1, y + h); j++) {
      const center = x + width / 2 + (j - y) * skew
      const extent = length * radius / h * Math.sqrt(1 - ((j - y) / h) ** 2)
      const shade = value + 9 * random() - 4 + (j > y + h - 1 ? 17 : 0)
      const r = color[0] + shade, g = color[1] + shade, b = color[2] + shade
      for (let i = Math.ceil(center - extent); i < center + extent; i++) {
        const p = 4 * (j * width + (i + width) % width)
        pixels[p] += opacity * (r - pixels[p])
        pixels[p + 1] += opacity * (g - pixels[p + 1])
        pixels[p + 2] += opacity * (b - pixels[p + 2])
      }
    }
  }

  for (const [step, gap] of [[4, 11], [2, 7], [1, 5]]) {
    for (let n = 0; n < width * (height - 24) / (gap * gap); n++) {
      const x = (n * gap % width) - width / 2 + gap * random()
      const y = 12 + gap * (Math.floor(n * gap / width) + random())
      const { band, light } = clouds(x, y)
      const dx = clouds(x + 1, y).band - band
      const dy = clouds(x, y + 1).band - band
      const r = Math.hypot(x - sunX, y - sunY)
      const line = Math.sin(band * 0.4 + 0.8 * Math.cos(x * 0.045))
      const brightness = random() * .32 + .16 * line - .08
      const color = mix(colors[Math.round(y)], [150,218,222], clamp(light*.76 + brightness))
      const angle = Math.atan2(-dx, dy) + (random() - 0.5) * 0.18
      stroke(x, y, angle, step * (4 + 4 * random()), step, mix(color, [255, 217, 67], clamp(1 - r / 154)), 0.85)
    }
  }
  // Broken concentric strokes leave flecks of blue between the gold halos.
  function star(x,y,size) {
    for (let i=0;i<80*size;i++) {
      const r = 3.6*size*random(), a = 2*Math.PI*random()
      const ring = .5+.5*Math.sin(r*.8+Math.sin(a*3))
      const color = mix([255,255,202],[255,182+60*ring,32],clamp(r/size))
      stroke(x+r*Math.cos(a),y+r*Math.sin(a),a+Math.PI/2,
        Math.min(r+2,3+random()*8),1+random()*1.7,color,
        r<size ? .95 : (.25+.67*ring)*(1-r/(3.6*size)))
    }
  }
  for (let i=-16;i<16;i++) {
    const x = (i+random()*.65)*128, y = 55+random()*265
    if (Math.hypot(x-sunX,y-sunY)>134) star(x,y,5+random()*10)
  }
  star(sunX,sunY,31)
  return pixels
}

if(typeof WorkerGlobalScope!=='undefined') {
  self.postMessage('ready')
  const pixels=paintSky()
  self.postMessage(pixels,[pixels.buffer])
}
