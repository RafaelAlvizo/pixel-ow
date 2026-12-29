import { canvas, TAU, relays, EDGE, clamp } from './core.js'
import { tokens } from './landmarks.js'
const size = 1024,
  scale = size / (EDGE * 2 + 30)
function marker(c, x, y, r, color, shape = 'circle', letter = '') {
  c.fillStyle = color
  c.strokeStyle = '#121428'
  c.lineWidth = 2.8
  c.beginPath()
  if (shape === 'diamond') {
    c.moveTo(x - r, y)
    c.lineTo(x, y - r)
    c.lineTo(x + r, y)
    c.lineTo(x, y + r)
    c.closePath()
  } else if (shape === 'square') c.rect(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6)
  else c.arc(x, y, r, 0, TAU)
  c.stroke()
  c.fill()
  if (letter) {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#15132d'
    c.font = 'bold ' + r * 1.35 + 'px sans-serif'
    c.fillText(letter, x, y + 1)
  }
}

export class MapView {
  constructor(game) {
    this.game = game
    const b = (this.base = canvas(size, size))
    b.translate(size / 2, size / 2)
    b.scale(scale, scale)
    b.fillStyle = '#22678a'
    b.fillRect(-190, -190, 380, 380)
    b.fillStyle = '#a7837e'
    b.fillRect(-165, -165, 330, 330)
    b.fillStyle = '#282743'
    b.fillRect(-154, -154, 308, 308)
    for (let i = -3; i <= 3; i++) {
      const t = i * 48
      b.fillStyle = '#686884'
      b.fillRect(t - 6.1, -153, 12.2, 306)
      b.fillRect(-153, t - 6.1, 306, 12.2)
    }
    for (let i = -3; i <= 3; i++) {
      b.fillStyle = '#8989a0'
      b.fillRect(i * 48 - 0.25, -153, 0.5, 306)
      b.fillRect(-153, i * 48 - 0.25, 306, 0.5)
    }
    for (const bl of game.view.city.buildings) {
      b.fillStyle = '#575574'
      b.fillRect(bl.x - 13, bl.z - 13, 26, 26)
      b.fillStyle = '#373651'
      b.fillRect(bl.x - 12.36, bl.z - 12.36, 24.72, 24.72)
      b.fillStyle = '#44405d'
      b.fillRect(bl.x - 10, bl.z - 9, 13, 11)
      b.fillRect(bl.x + 3, bl.z + 4, 8, 6)
    }
    for (const p of game.view.city.parks) {
      b.fillStyle = '#327568'
      b.fillRect(p.x - 14, p.z - 14, 28, 28)
      b.fillStyle = '#66958b'
      b.fillRect(p.x - 1, p.z - 14, 2, 28)
      b.fillRect(p.x - 14, p.z - 1, 28, 2)
    }
  }
  draw(canvas, full = false) {
    const c = canvas.getContext('2d'),
      g = this.game,
      p = g.p,
      s = g.s
    const R = canvas.width / 2,
      f = full ? R / 180 : R / 49
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, R * 2, R * 2)
    c.fillStyle = '#236388'
    c.fillRect(0, 0, 2 * R, 2 * R)
    c.translate(R, R)
    const rot = full ? 0 : -p.yaw
    const cx = full ? 0 : p.x,
      cz = full ? 0 : p.z
    c.save()
    c.rotate(rot)
    c.scale(f / scale, f / scale)
    c.drawImage(this.base.canvas, -size / 2 - cx * scale, -size / 2 - cz * scale)
    c.restore()
    const point = (pos, clamped = false) => {
      const dx = (pos.x - cx) * f,
        dz = (pos.z - cz) * f
      const k = clamped ? Math.min(1, (R - 18) / Math.hypot(dx, dz)) : 1
      return [(dx * Math.cos(rot) - dz * Math.sin(rot)) * k, (dz * Math.cos(rot) + dx * Math.sin(rot)) * k]
    }
    const draw = (pos, r, color, shape, txt, edge = false) => {
      const [x, y] = point(pos, edge)
      if (!full && Math.hypot(x, y) > R - 4) return
      marker(c, x, y, r, color, shape, txt)
    }
    if (g.race.active) {
      c.beginPath()
      for (const q of g.race.route) c.lineTo(...point(q))
      c.closePath()
      c.lineWidth = full ? 4 : 6
      c.strokeStyle = '#ffe589aa'
      c.stroke()
      for (const q of g.race.route) draw(q, full ? 7 : 5, '#c88959', 'square')
    }
    for (const b of g.street.crates) if (b.root) draw(b, full ? 4 : 5, '#6efaff', 'square')
    tokens.forEach((q, i) => {
      if (!s.tokens.includes(i)) draw(q, full ? 11 : 8, '#ff971f', 'circle', '$')
    })
    for (const b of g.construction.items) draw(b, 6, '#6ae49b', 'square')
    for (const car of g.street.cars)
      if (car !== g.car) {
        const [x, y] = point(car)
        c.save()
        c.translate(x, y)
        c.rotate(rot + car.yaw)
        c.fillStyle = '#17182b'
        c.fillRect(-5, -9, 10, 18)
        c.fillStyle = '#ede9ef'
        c.fillRect(-3, -7, 6, 14)
        c.fillStyle = '#544f75'
        c.fillRect(-3, -4, 6, 3)
        c.restore()
      }
    for (const e of g.combat.enemies) draw(e.pos, e.boss ? 12 : 8, '#ff355b', 'circle', '', e.mission)
    relays.forEach((pos, i) => {
      if (g.targetIndex === i) return
      draw(pos, full ? 11 : 8, i < s.cleared ? '#62fac2' : '#a9a2ba', 'diamond', i < s.cleared ? '✓' : '')
    })
    draw(g.race.active ? g.race.target : g.target, full ? 19 : 18, '#ffcf31', 'diamond', '!', true)
    if (s.waypoint) draw(s.waypoint, 15, '#66f5ff', 'diamond', '+', true)
    const [x, y] = point(p)
    c.save()
    c.translate(x, y)
    c.rotate(rot + p.yaw)
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(-46, -67)
    c.lineTo(46, -67)
    c.closePath()
    const grad = c.createLinearGradient(0, 0, 0, -67)
    grad.addColorStop(0, '#7bfbff75')
    grad.addColorStop(1, '#7bfbff00')
    c.fillStyle = grad
    c.fill()
    c.beginPath()
    c.moveTo(0, -17)
    c.lineTo(-13, 13)
    c.lineTo(0, 8)
    c.lineTo(13, 13)
    c.closePath()
    c.strokeStyle = '#191432'
    c.lineWidth = 8
    c.stroke()
    c.strokeStyle = '#fafaff'
    c.lineWidth = 3.2
    c.stroke()
    c.fillStyle = '#3effed'
    c.fill()
    c.restore()
  }
  setDestination(e, el) {
    const rect = el.getBoundingClientRect()
    const g = this.game
    let x = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 360, -163, 163)
    let z = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 360, -163, 163)
    for (const b of g.view.city.buildings) {
      const dx = x - b.x,
        dz = z - b.z
      if (Math.max(Math.abs(dx), Math.abs(dz)) > 13) continue
      if (Math.abs(dx) > Math.abs(dz)) x = b.x + Math.sign(dx) * 14.5
      else z = b.z + (dz < 0 ? -14.5 : 14.5)
    }
    g.s.waypoint = { x, z }
    g.audio.fx('click')
    this.draw(el, true)
    g.save()
  }
}
