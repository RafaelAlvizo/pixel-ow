import * as T from 'three'
import { vec, clamp, dist, random, dispose, EDGE, ease, plans, relays } from './core.js'
import { carModel, crateModel, relayModel, buildingMesh, pedestrian } from './models.js'
import { maxHP } from './progress.js'

const sharedBox = new T.BoxGeometry()
const dots = new Map()
function dot(color) {
  if (!dots.has(color)) dots.set(color, new T.MeshBasicMaterial({ color }))
  return new T.Mesh(sharedBox, dots.get(color))
}
const shade = new T.MeshBasicMaterial({
  transparent: true,
  color: 0x160f2d,
  opacity: 0.36,
  depthWrite: false,
})
const plane = new T.PlaneGeometry()
export function shadow(parent, w, d) {
  const m = new T.Mesh(plane, shade)
  m.rotation.x = -Math.PI / 2
  m.scale.set(w, d, 1)
  parent.add(m)
  return m
}
export class Effects {
  constructor(scene) {
    this.scene = scene
    this.items = []
  }
  burst(p, color, n = 6, force = 4) {
    for (let i = 0; i < n && this.items.length < 210; i++) {
      const obj = dot(i % 3 ? color : 0xffdb72)
      obj.position.copy(p)
      const scale = 0.038 + Math.random() * 0.11
      obj.scale.setScalar(scale)
      this.scene.add(obj)
      this.items.push({
        obj,
        life: 0.2 + Math.random() * 0.44,
        vel: vec((Math.random() - 0.5) * force, Math.random() * force, (Math.random() - 0.5) * force),
      })
    }
  }
  trace(from, to, color = 0xffde74) {
    const obj = dot(color)
    obj.position.lerpVectors(from, to, 0.5)
    obj.scale.set(0.026, 0.026, from.distanceTo(to))
    obj.lookAt(to)
    this.scene.add(obj)
    this.items.push({ obj, life: 0.057 })
  }
  tick(dt) {
    this.items = this.items.filter((f) => {
      f.life -= dt
      if (f.life <= 0) {
        f.obj.removeFromParent()
        return false
      }
      if (f.vel) {
        f.obj.position.addScaledVector(f.vel, dt)
        f.vel.y -= 12 * dt
        f.obj.rotation.z += dt * 5
        f.obj.rotation.x += dt * 7
        if (f.obj.position.y < 0.04) {
          f.obj.position.y = 0.04
          f.vel.y *= -0.38
        }
      }
      return true
    })
  }
}

const carStarts = [
  [5.57, 74, 0],
  [-5.64, 62, 2],
  [-37, 53.6, 1],
  [42.4, 24, 2],
  [78, -5.6, 3],
  [101.6, 67, 0],
  [90, -79, 2],
  [-72, -53.6, 3],
  [-5.6, -76, 2],
  [-101.6, 25, 2],
  [123, 138.4, 3],
  [-122, -138.4, 1],
  [-53.6, 91, 2],
  [42.4, -112, 2],
  [17, 101.6, 1],
]
const colors = [0xff2765, 0xffb314, 0x1ccdc9, 0xab55f0, 0x25a5fd, 0xfde3ad, 0xfb6840]
export class StreetLife {
  constructor(game) {
    this.game = game
    const { s, scene, solids } = game,
      r = random(367)
    this.cars = carStarts.map(([x, z, rot], i) => {
      const car = { x, z, yaw: (rot * Math.PI) / 2, ...s.cars[i], speed: 0, id: i }
      car.root = carModel(scene, colors[i % colors.length], i)
      car.shade = shadow(car.root, 2.26, 4.46)
      car.shade.position.y = 0.031
      this.place(car)
      return car
    })
    this.people = []
    for (let i = 0; i < 68; i++) {
      const x = i === 0 ? 9.86 : i === 1 ? -9.73 : (Math.floor(r() * 7) - 3) * 48 + (r() > 0.5 ? 9.88 : -9.88)
      const z = i === 0 ? 66 : i === 1 ? 70 : (Math.floor(r() * 6) - 3) * 48 + 24
      const ped = pedestrian(scene, i)
      ped.g.position.set(x, 0.115, z)
      ped.g.scale.setScalar(0.87 + r() * 0.22)
      this.people.push({ ...ped, z, rate: 0.71 + r() * 0.78, t: i < 2 ? 0 : r() * 12 })
    }
    this.traffic = []
    for (let i = 0; i < 12; i++) {
      const horizontal = i % 2 === 0,
        sign = i % 4 < 2 ? 1 : -1
      const lane = horizontal ? [48, 0, -48, 96, -96, 144][i / 2] : [48, -48, -96, 96, 144, -144][(i - 1) / 2]
      const mesh = carModel(scene, colors[(i + 2) % 7], i + 4)
      mesh.rotation.y = horizontal ? (-sign * Math.PI) / 2 : sign === 1 ? Math.PI : 0
      const sh = shadow(mesh, 2.11, 4.3)
      sh.position.y = 0.028
      this.traffic.push({
        mesh,
        horizontal,
        sign,
        lane: lane + (horizontal ? 1 : -1) * sign * 2.01,
        progress: i === 0 ? -5 : r() * 298 - 149,
        speed: 5 + r() * 4,
      })
    }
    this.relays = relays.map((p) => {
      solids.add(p.x, p.z, 1.26, 1.04, 2.4, 'relay')
      return relayModel(scene, p.x, p.z)
    })
    this.crates = []
    const positions = [
      [-5.77, 71],
      [5.63, 58],
      [6.12, 32],
      [16, 42.5],
      [-5.34, 30],
      [-16, 53.4],
    ]
    for (let i = -3; i < 3; i++)
      for (let j = -3; j < 3; j++) {
        positions.push([i * 48 + (r() > 0.5 ? 5.55 : -5.55), j * 48 + 17 + r() * 12])
        positions.push([i * 48 + 19 + r() * 12, j * 48 + (r() > 0.5 ? 5.55 : -5.55)])
      }
    for (const [x, z] of positions) {
      if (solids.query(x, z, 2, 2).some((b) => b.top > 0.3)) continue
      const c = { x, z, id: this.crates.length }
      this.crates.push(c)
      if (!s.looted[c.id] || s.looted[c.id] <= s.playTime) this.spawnCrate(c)
    }
  }
  spawnCrate(c) {
    c.root = crateModel(this.game.scene)
    c.root.position.set(c.x, 0.011, c.z)
    c.box = this.game.solids.add(c.x, c.z, 1.36, 1.34, 1.06, 'crate', 0, c)
  }
  loot(c) {
    if (!c.root) return
    const g = this.game,
      s = g.s
    g.solids.remove(c.box)
    g.effects.burst(c.root.position.clone().add(vec(0, 0.7, 0)), 0x38f8e9, 16)
    dispose(c.root)
    c.root = null
    c.box = null
    s.looted[c.id] = s.playTime + 160
    s.scrap += 8
    s.credits += 35
    s.reserves[0] += 30
    s.reserves[2] += 6
    s.crates++
    if (s.crates % 3 === 0) s.kits++
    g.reward(30)
    g.audio.fx('loot')
    g.ui.notify(
      'Suministros',
      '+8 piezas   ·   +$35   ·   +30 balas' + (s.crates % 3 === 0 ? '   ·   +1 botiquín' : '')
    )
  }
  place(car) {
    const { solids } = this.game
    if (car.box) solids.remove(car.box)
    const a = Math.abs(Math.cos(car.yaw)),
      b = Math.abs(Math.sin(car.yaw))
    car.box = solids.add(car.x, car.z, a * 2.2 + b * 4.21, b * 2.2 + a * 4.21, 1.48, 'car', 0, car)
    car.root.position.set(car.x, 0.005, car.z)
    car.root.rotation.y = -car.yaw
  }
  nearest() {
    return this.cars.find((c) => dist(c, this.game.p) < 3.64)
  }
  toggle() {
    const g = this.game,
      p = g.p
    if (g.car) {
      const car = g.car
      for (const a of [Math.PI / 2, -Math.PI / 2, 0, Math.PI]) {
        const d = Math.abs(a) === Math.PI / 2 ? 2.17 : 3.38
        const x = p.x + Math.sin(car.yaw + a) * d,
          z = p.z - Math.cos(car.yaw + a) * d
        if (
          Math.max(Math.abs(x), Math.abs(z)) >= EDGE - 1 ||
          g.solids.query(x, z, 0.85, 0.85).some((b) => b.top > 0.4)
        )
          continue
        Object.assign(p, { x, z, y: 0.2, yaw: car.yaw, vx: 0, vz: 0, vy: 0 })
        car.speed = 0
        g.car = null
        g.pitch = -0.1
        g.audio.fx('click')
        g.save()
        return
      }
      g.ui.notify('Salida bloqueada', 'Mueve el auto a un espacio libre.')
      return
    }
    const car = this.nearest()
    if (!car || p.y > 2.3) return
    g.car = car
    g.construction.stop()
    g.reload = 0
    g.aim = 0
    g.pitch = -0.175
    g.audio.fx('click')
    Object.assign(p, { x: car.x, z: car.z, y: 0, yaw: car.yaw, vx: 0, vz: 0, vy: 0 })
    g.ui.notify('Al volante', 'W S  Acelerar / frenar   ·   A D  Girar   ·   F  Salir')
  }
  drive(dt, x, z, boost, brake) {
    const g = this.game,
      p = g.p,
      c = g.car
    c.speed = ease(
      c.speed,
      brake ? 0 : z > 0 ? z * (boost ? 34 : 22) : z * 11,
      brake ? 6 : z === 0 ? 1.32 : 1.68,
      dt
    )
    const yaw = c.yaw + x * 1.85 * dt * clamp(c.speed / 4, -1, 1)
    const nx = c.x + Math.sin(yaw) * c.speed * dt,
      nz = c.z - Math.cos(yaw) * c.speed * dt
    const a = Math.abs(Math.cos(yaw)),
      b = Math.abs(Math.sin(yaw))
    const w = a * 2.03 + b * 3.98,
      d = b * 2.03 + a * 3.98
    let blocked = Math.max(Math.abs(nx), Math.abs(nz)) > EDGE - 2.7
    for (const ob of g.solids.query(nx, nz, w, d)) {
      if (ob === c.box || ob.top < 0.4) continue
      if (ob.kind === 'crate') this.loot(ob.owner)
      else blocked = true
    }
    if (!blocked) {
      c.x = nx
      c.z = nz
      c.yaw = yaw
    } else {
      if (Math.abs(c.speed) > 5) {
        g.shock = 0.038
        g.audio.fx('build')
      }
      c.speed *= -0.22
    }
    const diff = Math.atan2(Math.sin(c.yaw - p.yaw), Math.cos(c.yaw - p.yaw))
    p.yaw += diff * (1 - Math.exp(-dt * 5))
    p.x = c.x
    p.z = c.z
    this.place(c)
  }
  tick(dt) {
    const g = this.game,
      { p, s } = g
    for (const c of this.cars) c.root.visible = dist(c, p) < 105
    for (const ped of this.people) {
      ped.g.visible = dist(ped.g.position, p) < 55
      if (!ped.g.visible) continue
      ped.t += dt * ped.rate
      ped.g.position.z = ped.z + 10 * Math.sin(ped.t * 0.14)
      ped.g.rotation.y = Math.cos(ped.t * 0.14) < 0 ? 0 : Math.PI
      ped.legs[0].rotation.x = Math.sin(ped.t * 6) * 0.52
      ped.legs[1].rotation.x = -ped.legs[0].rotation.x
    }
    for (const t of this.traffic) {
      const pos = t.mesh.position
      const next = t.progress + dt * t.speed * t.sign
      const x = t.horizontal ? next : t.lane,
        z = t.horizontal ? t.lane : next
      const blocked =
        dist(p, { x, z }) < (g.car ? 5.6 : 3.4) ||
        g.solids.query(x, z, t.horizontal ? 4 : 2, t.horizontal ? 2 : 4).some((b) => b.top > 0.33)
      t.stopped = blocked ? (t.stopped || 0) + dt : 0
      if (t.stopped > 6 && dist(p, pos) > 58) {
        t.progress = -t.sign * 154
        t.stopped = 0
      }
      if (!blocked) t.progress = Math.abs(next) > 157 ? -Math.sign(next) * 156 : next
      pos.set(t.horizontal ? t.progress : t.lane, 0.01, t.horizontal ? t.lane : t.progress)
      t.mesh.visible = dist(p, pos) < 102
    }
    for (let i = 0; i < this.relays.length; i++) {
      const active = i === g.targetIndex
      this.relays[i].screen.material.color.set(active ? 0xffca28 : i < s.cleared ? 0x28ffd0 : 0x8092ae)
    }
    for (const c of this.crates) {
      if (c.root) c.root.visible = dist(c, p) < 85
      else if (
        s.looted[c.id] <= s.playTime &&
        dist(c, p) > 10 &&
        !g.solids.query(c.x, c.z, 1.4, 1.4).some((b) => b.top > 0.4)
      )
        this.spawnCrate(c)
    }
  }
}

export class Construction {
  constructor(game) {
    this.game = game
    this.on = false
    this.idx = 0
    this.rot = 0
    this.items = []
    this.material = new T.MeshBasicMaterial({
      color: 0x49ffce,
      transparent: true,
      opacity: 0.49,
      depthWrite: false,
    })
    this.previews = plans.map((_, i) => {
      const mesh = buildingMesh(i, this.material)
      mesh.visible = false
      game.scene.add(mesh)
      return mesh
    })
    for (const b of game.s.builds) this.create(b)
  }
  toggle() {
    if (this.game.car) return
    if (this.on) {
      this.stop()
      return
    }
    this.on = true
    this.game.reload = 0
    this.rot = Math.round((this.game.p.yaw * 2) / Math.PI)
    this.game.audio.fx('click')
  }
  stop() {
    this.on = false
    this.previews.forEach((m) => (m.visible = false))
  }
  create(data) {
    const { x, y, z, rot, idx } = data,
      plan = plans[idx]
    const root = buildingMesh(idx)
    root.position.set(x, y, z)
    root.rotation.y = (-rot * Math.PI) / 2
    this.game.scene.add(root)
    const item = { ...data, root, boxes: [], cool: 0 }
    const add = (px, pz, w, d, h) =>
      item.boxes.push(this.game.solids.add(px, pz, rot % 2 ? d : w, rot % 2 ? w : d, h, 'build', y, item))
    if (idx === 1) {
      for (let j = 0; j < 6; j++) {
        const off = 1.4167 - j * 0.5667,
          a = (rot * Math.PI) / 2
        add(x - Math.sin(a) * off, z + Math.cos(a) * off, 3.4, 0.568, (j + 1) * 0.375)
      }
    } else add(x, z, plan.w, plan.d, plan.h)
    this.items.push(item)
  }
  remove(b, refund = false) {
    if (!this.items.includes(b)) return
    const g = this.game
    for (const box of b.boxes) g.solids.remove(box)
    dispose(b.root)
    this.items.splice(this.items.indexOf(b), 1)
    if (refund) {
      g.s.scrap += Math.floor(plans[b.idx].cost * 0.75)
      g.audio.fx('build')
    }
    g.effects.burst(vec(b.x, b.y + 0.54, b.z), 0x52d7eb, 12)
  }
  preview() {
    const g = this.game,
      p = g.p,
      idx = this.idx,
      plan = plans[idx]
    const cam = g.view.cam,
      o = cam.position,
      dir = cam.getWorldDirection(vec())
    const range = clamp(5 + g.pitch * 5, 2.35, 7)
    const x = Math.round((p.x + Math.sin(p.yaw) * range) * 2) / 2,
      z = Math.round((p.z - Math.cos(p.yaw) * range) * 2) / 2
    const w = this.rot % 2 ? plan.d : plan.w,
      d = this.rot % 2 ? plan.w : plan.d
    const below = g.solids.query(x, z, w - 0.06, d - 0.06)
    const y = below.reduce(
      (h, b) => (b.top <= p.y + 0.49 && b.kind !== 'car' && b.kind !== 'crate' ? Math.max(b.top, h) : h),
      0.02
    )
    this.aimed = g.solids.ray(o, dir, 12).hit?.owner
    if (!this.items.includes(this.aimed))
      this.aimed = this.items.find((b) => dist(b, { x, z }) < 2.06 && Math.abs(b.y - p.y) < 3.1)
    this.problem =
      g.s.scrap < plan.cost
        ? 'Faltan piezas'
        : this.items.length >= 100
          ? 'Límite de 100 estructuras'
          : Math.max(Math.abs(x), Math.abs(z)) > 162 ||
              below.some((b) => b.top > y + 0.01 && b.bottom < y + plan.h) ||
              relays.some((q) => dist(q, { x, z }) < 2.85) ||
              y > 18
            ? 'Espacio ocupado'
            : ''
    this.data = { x, y, z, idx, rot: this.rot, hp: plan.hp }
    this.previews.forEach((m, i) => (m.visible = idx === i))
    const m = this.previews[idx]
    this.material.color.set(this.problem ? 0xff3355 : 0x39ffd9)
    m.rotation.y = (-this.rot * Math.PI) / 2
    m.position.set(x, y, z)
  }
  place() {
    this.preview()
    if (this.problem) {
      this.game.audio.fx('fail')
      return
    }
    this.game.s.scrap -= plans[this.idx].cost
    this.game.s.built++
    this.game.audio.fx('build')
    this.create(this.data)
    this.game.effects.burst(vec(this.data.x, this.data.y + 0.2, this.data.z), 0x27efc5, 10)
    this.game.save()
  }
  tick(dt) {
    const g = this.game
    if (this.on) this.preview()
    for (const b of this.items) {
      b.root.visible = dist(b, g.p) < 90
      if (b.idx === 3 && dist(b, g.p) < 1.65 && Math.abs(g.p.y - b.y) < 0.8)
        g.s.hp = Math.min(maxHP(g.s), g.s.hp + dt * 10)
      if (b.idx !== 2) continue
      b.cool -= dt
      if (b.cool > 0) continue
      const pos = vec(b.x, b.y + 1.46, b.z)
      const foe = g.combat.closestVisible(pos, 26, b)
      if (!foe) {
        b.cool = 0.2
        continue
      }
      b.root.rotation.y = Math.atan2(pos.x - foe.pos.x, pos.z - foe.pos.z)
      b.cool = 0.35
      g.effects.trace(pos, foe.pos, 0x49faff)
      g.combat.hit(foe, 18 * (1 + g.s.upgrades[4] * 0.35))
    }
  }
}
