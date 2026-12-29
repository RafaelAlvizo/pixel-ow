import { Batch, group, unlit, TAU, vec, dist } from './core.js'

function boardwalk(scene, solids) {
  const base = group(scene, 158, 0, 48),
    frame = new Batch(),
    lights = new Batch()
  frame.box(0, 0.114, 0, 12, 0.228, 39, 0x884353)
  for (const k of [-1, 1]) {
    frame.box(k * 2, 9.4, 7 * k, 1, 21.8, 1.3, 0xf24873, 0, 1, 0.65 * k)
    frame.box(k * 2, 9.4, -7 * k, 1, 21.8, 1.3, 0xf24873, 0, 1, -0.65 * k)
    frame.box(k * 2, 18, 0, 1, 4, 4, 0x533566)
    lights.box(k * 2.6, 18, 0, 0.36, 2, 2, 0xffe450)
    for (const j of [-1, 1]) solids.add(158 + k * 2, 48 + j * 13.6, 1, 1.7, 3)
  }
  frame.box(0, 18, 0, 6, 1.8, 1.8, 0x59456b)
  frame.mesh(base)
  lights.mesh(base, unlit, false)
  const wheel = group(base, 0, 18, 0),
    rim = new Batch(),
    neon = new Batch()
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48
    const y = Math.sin(a),
      z = Math.cos(a)
    for (const k of [-1, 1]) {
      rim.box(k * 1.32, y * 15, z * 15, 0.39, 2.08, 0.41, 0x94355d, 0, 1, -a)
      neon.box(k * 1.57, y * 15, z * 15, 0.198, 1.93, 0.23, i % 2 ? 0xff599f : 0xffe479, 0, 1, -a)
      neon.box(k * 1.49, y * 13, z * 13, 0.189, 1.57, 0.132, 0x51fff2, 0, 1, -a)
      if (i % 3 === 0) rim.box(k * 1.22, y * 7.5, z * 7.5, 0.27, 0.27, 15, 0xffdcaa, 0, 1, -a)
    }
    if (i % 3 === 0) rim.box(0, y * 15, z * 15, 3, 0.26, 0.26, 0x502744)
  }
  rim.mesh(wheel)
  neon.mesh(wheel, unlit, false)
  const cabins = []
  for (let i = 0; i < 16; i++) {
    const b = new Batch(),
      color = [0xff4e6f, 0x5efbea, 0xffc11c, 0x8470ff][i % 4]
    b.box(0, -1.53, 0, 2.35, 1, 2.36, color)
    b.box(0, -0.721, 0, 2.158, 0.7, 2.11, 0x3f4d75)
    b.box(0, -0.24, 0, 2.44, 0.29, 2.44, color)
    cabins.push(b.mesh(base))
  }
  return (t) => {
    wheel.rotation.x = t * 0.109
    cabins.forEach((m, i) => {
      const a = (i * TAU) / 16 - wheel.rotation.x
      m.position.set(0, 18 + Math.sin(a) * 15, Math.cos(a) * 15)
    })
  }
}

function port(scene, solids) {
  const b = new Batch(),
    light = new Batch()
  for (let j = 0; j < 2; j++) {
    const z = -64 - j * 44
    b.at(-159, 0, z, Math.PI * 0.5)
    for (const k of [-1, 1]) {
      b.box(k * 2, 11, 0, 0.95, 22, 1.12, 0xe76634)
      b.box(k * 2, 20, 0, 1.27, 4, 1.36, 0xffbd39)
      b.box(k * 2, 11, 0, 0.29, 21, 0.29, 0xc64936, 0, 1, 0.39)
      solids.add(-159, z - k * 2, 1.12, 0.96, 22)
    }
    for (let n = 0; n < 13; n++) b.box(0, n * 1.6 + 0.7, 0, 4.08, 0.3, 1.04, 0xe09937)
    b.box(0, 17.83, -9, 3.7, 1.49, 37, 0xff9c28)
    b.box(0, 19.79, -6, 2.18, 2.77, 3, 0xed7338)
    b.box(0, 20.15, -6.1, 2.29, 1.23, 3.11, 0x30627d)
    b.box(0, 19, 6, 3.68, 2.48, 6, 0xa54754)
    b.box(0, 21, -9, 0.17, 0.19, 22, 0x574266, 0, 1, -0.246)
    for (const k of [-1, 1]) b.box(k * 1.1, 11, -19, 0.098, 12, 0.098, 0x322d47)
    b.box(0, 5, -19, 2.77, 0.77, 1.49, 0xffb42c)
    light.box(-159, 22.6, z, 1, 0.7, 0.7, 0xff3a5b)
    for (let i = 0; i < 4; i++) {
      const h = i % 3 === 0 ? 4.6 : 2.3,
        x = -160 + (i % 2) * 3,
        d = z + 7 + Math.floor(i / 2) * 7
      const col = [0x35759a, 0xde6650, 0xffb540, 0x47a6a7][i]
      b.at(x, 0, d)
      b.box(0, h / 2, 0, 2.66, h, 6.3, col)
      for (let k = -5; k <= 5; k++) b.box(0, h / 2, k * 0.54, 2.75, h - 0.33, 0.29, col, 0, 0.72)
      solids.add(x, d, 2.71, 6.31, h)
    }
  }
  b.mesh(scene)
  light.mesh(scene, unlit, false)
}
function lighthouse(scene, solids) {
  const b = new Batch(),
    l = new Batch()
  b.at(98, 0, -158)
  l.at(98, 0, -158)
  for (let i = 0; i < 7; i++) {
    const w = 7 - 0.45 * i
    b.box(0, 1.77 + 3.5 * i, 0, w, 3.51, w, i % 2 ? 0xf1395c : 0xffdecb)
    if (i < 6) b.box(0, 1.92 + 3.5 * i, w / 2, 0.86, 1.31, 0.12, 0x393f63)
  }
  b.box(0, 24.88, 0, 6.1, 0.71, 6.1, 0x383858)
  b.box(0, 28.11, 0, 5.1, 0.54, 5.1, 0xd5404f)
  b.box(0, 28.88, 0, 3.9, 1.16, 3.9, 0xd5404f)
  b.box(0, 29.65, 0, 2.05, 0.6, 2.05, 0xb53353)
  l.box(0, 26.56, 0, 3.69, 2.71, 3.69, 0xffeb93)
  l.box(0, 30.12, 0, 0.61, 0.61, 0.61, 0xff5168)
  b.mesh(scene)
  l.mesh(scene, unlit, false)
  solids.add(98, -158, 7, 7, 29)
}

export const tokens = [
  { x: -155, z: -85, name: 'Las grúas' },
  { x: 93, z: -158, name: 'El faro' },
  { x: -18, z: 24, name: 'Parque Central' },
  { x: 154, z: 48, name: 'La rueda' },
  { x: -72, z: 65, name: 'Jardines de Aurora' },
  { x: 24, z: 128, name: 'Palmeral' },
]

export class Landmarks {
  constructor(g) {
    this.g = g
    this.wheel = boardwalk(g.scene, g.solids)
    port(g.scene, g.solids)
    lighthouse(g.scene, g.solids)
    this.coins = tokens.map((t, i) => {
      const b = new Batch()
      b.box(0, 0, 0, 0.74, 1.18, 0.32, 0xffaf22)
      b.box(0, 0, 0, 1.16, 0.77, 0.32, 0xffaf22)
      b.box(0, 0, 0, 0.88, 0.88, 0.36, 0xffdf47, 0.0)
      b.box(0, 0, 0, 0.19, 0.58, 0.38, 0xff9136)
      b.box(0.07, 0.19, 0, 0.11, 0.18, 0.4, 0xfffeac)
      const m = b.mesh(g.scene, unlit, false)
      m.position.set(t.x, 1.54, t.z)
      m.visible = !g.s.tokens.includes(i)
      return m
    })
    this.birds = Array.from({ length: 7 }, (_, i) => {
      const b = new Batch()
      b.box(0, 0, 0, 0.15, 0.19, 0.67, 0x594160)
      for (const k of [-1, 1]) {
        b.box(k * 0.29, 0.11, 0, 0.54, 0.16, 0.23, 0x594160)
        b.box(k * 0.63, 0.23, 0.03, 0.27, 0.14, 0.21, 0x594160)
      }
      return b.mesh(g.scene, unlit, false)
    })
  }
  tick(t) {
    const g = this.g,
      s = g.s
    this.wheel(t)
    this.birds.forEach((b, i) => {
      const phase = t * 0.035 + i * 0.036
      b.position.set(
        62 * Math.sin(phase) - 12,
        17 + Math.abs(3 - i) * 0.66 + Math.sin(t * 2 + i) * 0.2,
        66 - 51 * Math.cos(phase) + Math.abs(3 - i) * 1.9
      )
      b.rotation.y = -phase - Math.PI / 2
    })
    this.coins.forEach((m, i) => {
      if (!m.visible) return
      m.rotation.y = t * 1.8 + i
      m.position.y = 1.58 + Math.cos(t * 3 + i) * 0.19
      if (g.started && dist(g.p, tokens[i]) < 1.75 && g.p.y < 3) {
        m.visible = false
        s.tokens.push(i)
        const all = s.tokens.length === tokens.length
        const bonus = all ? 400 : 75
        s.credits += bonus
        g.reward(all ? 250 : 60)
        g.effects.burst(m.position, 0xffdf59, 24)
        g.audio.fx(all ? 'level' : 'loot')
        g.ui.notify(
          all ? 'Colección completa' : tokens[i].name,
          'Ficha solar  ' + s.tokens.length + ' / 6    ·    +$' + bonus
        )
        g.save()
      }
    })
  }
}
