import { Batch, dist, unlit, group, vec } from './core.js'

const route = [
  [0, 48],
  [0, 0],
  [0, -48],
  [48, -48],
  [96, -48],
  [144, -48],
  [144, 0],
  [144, 48],
  [144, 96],
  [96, 96],
  [48, 96],
  [0, 96],
].map(([x, z]) => ({ x, z }))

function arch(scene) {
  const root = group(scene),
    b = new Batch(),
    glow = new Batch()
  for (const sign of [-1, 1]) {
    b.box(sign * 6.6, 2.95, 0, 0.68, 5.9, 0.62, 0x302444)
    glow.box(sign * 6.33, 2.95, 0, 0.14, 5.8, 0.72, 0x36ffed)
    for (let n = 0; n < 6; n++) glow.box(sign * 6.6, 0.65 + n * 0.9, 0, 0.42, 0.39, 0.73, 0xffb92e)
    for (let j = 0; j < 3; j++) glow.box(sign * 5.7, 1.38 + j * 0.37, 0, 0.36, 0.37, 0.36, 0xffd533)
    glow.box(sign * 5.37, 1.75, 0, 0.34, 0.4, 0.35, 0xffd533)
  }
  b.box(0, 5.8, 0, 13.86, 1.23, 0.672, 0x18162f)
  glow.box(0, 5.19, 0, 13.88, 0.089, 0.7, 0x27ffee)
  glow.box(0, 6.42, 0, 13.88, 0.089, 0.7, 0x27ffee)
  for (let i = 0; i < 24; i++)
    glow.box((i - 11.5) * 0.56, 5.52 + (i % 2) * 0.56, 0, 0.559, 0.559, 0.72, 0xfff3dc)
  b.mesh(root)
  glow.mesh(root, unlit, false)
  root.visible = false
  return root
}

export class Circuit {
  constructor(g) {
    this.g = g
    this.gate = arch(g.scene)
    this.active = false
    this.index = 0
    this.count = 0
    this.seconds = 0
    this.limit = 90
    this.route = route
  }
  get target() {
    return route[this.index]
  }
  get label() {
    return (
      'Puerta ' +
      (this.count + 1) +
      ' / ' +
      route.length +
      '  ·  ' +
      Math.ceil(this.limit - this.seconds) +
      ' s'
    )
  }
  toggle() {
    const g = this.g
    if (!g.car) return
    if (this.active) {
      this.stop()
      return
    }
    if (g.combat.active) {
      g.ui.notify('Defensa en curso', 'Termina la oleada antes de correr.')
      return
    }
    // Pick the nearest starting gate, preferring a route ahead of the car.
    const cost = (q) => {
      const dx = q.x - g.p.x,
        dz = q.z - g.p.z
      const ahead = dx * Math.sin(g.car.yaw) - dz * Math.cos(g.car.yaw)
      return dist(q, g.p) + (ahead <= 6 ? 46 : 0)
    }
    this.index = route.indexOf([...route].sort((a, b) => cost(a) - cost(b))[0])
    this.active = true
    this.seconds = 0
    this.count = 0
    this.place()
    g.audio.fx('level')
    g.ui.notify('Circuito neón', 'Cruza las 12 puertas en 90 s. Usa el turbo en las rectas.')
  }
  place() {
    const to = this.target,
      from = route[(this.index + route.length - 1) % route.length]
    this.gate.visible = true
    this.gate.position.set(to.x, 0.02, to.z)
    this.gate.rotation.y = Math.atan2(to.x - from.x, to.z - from.z)
  }
  stop() {
    if (!this.active) return
    this.active = false
    this.gate.visible = false
    this.g.ui.notify('Contrarreloj terminada', 'Puedes volver a intentarlo desde cualquier auto.')
  }
  tick(dt) {
    if (!this.active) return
    const g = this.g,
      s = g.s
    this.seconds += dt
    if (!g.car || this.seconds > this.limit) {
      this.stop()
      return
    }
    if (dist(g.p, this.target) > 6.75) return
    g.effects.burst(vec(g.p.x, 2, g.p.z), 0x41ffdf, 22)
    this.count++
    if (this.count === route.length) {
      this.active = false
      this.gate.visible = false
      const record = !s.bestLap || this.seconds < s.bestLap
      if (record) s.bestLap = this.seconds
      s.races++
      s.credits += 250
      g.reward(140)
      g.audio.fx('level')
      g.ui.notify(
        record ? 'Nuevo récord' : 'Circuito completado',
        this.seconds.toFixed(2) + ' s  ·  +$250  ·  +140 XP'
      )
      g.save()
    } else {
      g.audio.fx('loot')
      this.index = (this.index + 1) % route.length
      this.place()
    }
  }
}
