import { clamp, dist, ease, EDGE, guns, spawn, relays, district, districts } from './core.js'
import { load, save, options, maxHP, maxShield, addXP } from './progress.js'
import { View } from './render.js'
import { Hero } from './models.js'
import { AudioEngine } from './audio.js'
import { StreetLife, Construction, Effects, shadow } from './objects.js'
import { Combat } from './combat.js'
import { Controls } from './input.js'
import { Hud } from './hud.js'
import { Circuit } from './circuit.js'
import { Landmarks } from './landmarks.js'

export class Game {
  constructor() {
    this.s = load()
    this.options = options()
    this.touch = matchMedia('(pointer: coarse)').matches
    this.view = new View(document.getElementById('view'), this.options.quality)
    this.scene = this.view.scene
    this.solids = this.view.solids
    this.audio = new AudioEngine(this.options)
    this.effects = new Effects(this.scene)
    this.p = { x: this.s.x, z: this.s.z, y: 0, yaw: this.s.yaw, vy: 0, vx: 0, vz: 0, ground: true, jumps: 0 }
    this.pitch = -0.094
    this.aim = 0
    this.recoil = 0
    this.shock = 0
    this.reload = 0
    this.dead = 0
    this.started = false
    this.page = ''
    this.car = null
    this.stamina = 1
    this.hurtTime = 0
    this.t = 0
    this.saveTime = 0
    this.steps = 0
    this.hero = new Hero(this.scene)
    this.shadow = shadow(this.scene, 0.85, 0.53)
    this.landmarks = new Landmarks(this)
    this.street = new StreetLife(this)
    this.construction = new Construction(this)
    this.combat = new Combat(this)
    this.race = new Circuit(this)
    this.placePlayer()
    this.ui = new Hud(this)
    this.controls = new Controls(this)
    this.prev = performance.now()
    this.tick(0)
    this.view.draw(this.s.time, this.t)
    window.addEventListener('pagehide', () => this.save())
    this.frame = this.frame.bind(this)
    requestAnimationFrame(this.frame)
  }
  get targetIndex() {
    return this.s.cleared < 6 ? this.s.cleared : (this.s.contracts * 5 + 2) % 6
  }
  get target() {
    return relays[this.targetIndex]
  }
  placePlayer() {
    const p = this.p
    const surface = this.solids.query(p.x, p.z, 0.74, 0.74).reduce((h, b) => Math.max(h, b.top), 0)
    if (surface > 21) Object.assign(p, spawn, { y: 0 })
    else p.y = surface
  }
  save() {
    const s = this.s
    if (this.dead) return
    s.x = this.p.x
    s.z = this.p.z
    s.yaw = this.p.yaw
    s.builds = this.construction.items.map(({ x, y, z, hp, rot, idx }) => ({ x, y, z, hp, rot, idx }))
    s.cars = this.street.cars.map(({ x, z, yaw }) => ({ x, z, yaw }))
    if (!save(s) && !this.warned) {
      this.ui.notify('Guardado desactivado', 'El navegador bloqueó el almacenamiento local.')
      this.warned = true
    }
  }
  open(page) {
    this.audio.start()
    this.audio.tick(false, null, true)
    this.page = page
    this.controls.release()
    this.save()
    this.ui.menu.show(page)
  }
  close() {
    this.page = ''
    this.ui.menu.hide()
    this.started = true
    this.controls.capture()
    this.prev = performance.now()
  }
  reward(xp) {
    const before = this.s.level
    if (addXP(this.s, xp)) {
      this.audio.fx('level')
      this.ui.notify(
        'Nivel ' + this.s.level,
        before < 2
          ? '¡Escopeta M-12 desbloqueada!   ·   +$100'
          : 'Mejoras disponibles en el taller   ·   +$100'
      )
    }
  }
  interact() {
    if (this.car) {
      this.street.toggle()
      return
    }
    if (dist(this.p, this.target) < 3.35 && !this.combat.active) {
      this.combat.begin()
      return
    }
    const c = this.street.crates.find((c) => c.root && dist(c, this.p) < 2.76)
    if (c) {
      this.street.loot(c)
      return
    }
    if (this.street.nearest()) this.street.toggle()
  }
  hurt(dmg) {
    if (this.dead) return
    const s = this.s
    const absorbed = Math.min(dmg, s.shield)
    s.shield -= absorbed
    s.hp = Math.max(0, s.hp - dmg + absorbed)
    this.hurtTime = 5
    this.shock = 0.036
    this.audio.fx('hurt')
    if (s.hp <= 0) {
      this.dead = 3.5
      this.controls.release()
      this.construction.stop()
    }
  }
  respawn() {
    this.dead = 0
    this.car = null
    this.combat.clear()
    this.race.stop()
    Object.assign(this.p, spawn, { yaw: 0, vx: 0, vy: 0, vz: 0, y: 0 })
    this.placePlayer()
    this.pitch = -0.094
    this.reload = 0
    this.hurtTime = 0
    this.s.hp = maxHP(this.s)
    this.s.shield = maxShield(this.s)
    this.s.reserves[0] = Math.max(60, this.s.reserves[0])
    this.s.magazines[0] = 30
    this.combat.grace = 5
    this.controls.reset()
    this.ui.notify('De vuelta en Bahía Sur', 'Tu progreso se ha conservado.')
    this.save()
  }
  heal() {
    const s = this.s
    if (s.hp >= maxHP(s) || s.kits <= 0) {
      this.ui.notify('Botiquín', s.kits ? 'Ya tienes la vida al máximo.' : 'Compra botiquines en el taller.')
      return
    }
    s.kits--
    s.hp = Math.min(maxHP(s), s.hp + 65)
    this.audio.fx('loot')
    this.ui.notify('Vida recuperada', 'Quedan ' + s.kits + ' botiquines.')
  }
  equip(id) {
    if (this.car) return
    if (id === 2 && this.s.level < 2) {
      this.ui.notify('M-12 bloqueada', 'Alcanza el nivel 2 para usar la escopeta.')
      return
    }
    if (this.s.gun === id) return
    this.reload = 0
    this.s.gun = id
    this.audio.fx('reload')
  }
  startReload(auto = false) {
    const s = this.s,
      id = s.gun
    if (this.reload > 0 || this.car || s.magazines[id] === guns[id].mag) return
    if (!s.reserves[id] && id !== 1) {
      if (!auto) this.ui.notify('Sin munición', 'Usa la pistola o compra balas en el taller.')
      return
    }
    this.reload = guns[id].reload
    this.audio.fx('reload')
  }
  jump() {
    if (this.car) return
    const p = this.p
    if (!p.ground && (!this.s.upgrades[3] || p.jumps >= 2)) return
    p.vy = 8.15
    p.ground = false
    p.jumps++
    this.audio.fx('jump')
  }
  walk(dt, x, z, sprint) {
    const p = this.p,
      length = Math.hypot(x, z)
    const running = sprint && length > 0.12 && this.aim < 0.2 && !this.exhausted
    this.stamina = clamp(this.stamina + dt * (running ? -0.12 : 0.19), 0, 1)
    if (this.stamina < 0.01) this.exhausted = true
    if (this.stamina > 0.26) this.exhausted = false
    const speed = ((running ? 9.1 : 5.33) * (1 - this.aim * 0.52)) / Math.max(1, length)
    const sn = Math.sin(p.yaw),
      cs = Math.cos(p.yaw)
    p.vx = ease(p.vx, (sn * z + cs * x) * speed, 17, dt)
    p.vz = ease(p.vz, (sn * x - cs * z) * speed, 17, dt)
    // Resolve the two horizontal axes independently to slide along walls.
    for (const axis of ['x', 'z']) {
      const delta = dt * (axis === 'x' ? p.vx : p.vz)
      p[axis] = clamp(p[axis] + delta, -EDGE + 0.65, EDGE - 0.65)
      for (const b of this.solids.query(p.x, p.z, 0.7, 0.7)) {
        const step = p.ground ? 0.425 : 0.055
        if (b.top <= p.y + step || b.bottom > p.y + 1.95) continue
        const span = (axis === 'x' ? b.w : b.d) * 0.5 + 0.351
        p[axis] = b[axis] + (p[axis] < b[axis] ? -span : span)
      }
    }
    const floor = this.solids
      .query(p.x, p.z, 0.7, 0.7)
      .reduce((y, b) => (b.top <= p.y + 0.43 ? Math.max(b.top, y) : y), 0)
    this.floor = floor
    p.vy -= 21 * dt
    p.y += dt * p.vy
    if (p.y <= floor && p.vy <= 0) {
      p.ground = true
      p.vy = 0
      p.y = floor
      p.jumps = 0
    } else p.ground = false
    this.steps -= dt
    if (p.ground && length > 0.2 && this.steps <= 0) {
      this.audio.fx('walk')
      this.steps = running ? 0.264 : 0.36
    }
  }
  tick(dt) {
    const p = this.p,
      s = this.s,
      c = this.controls
    this.t += dt
    if (this.dead) {
      this.dead -= dt
      if (this.dead <= 0) this.respawn()
      return
    }
    if (this.started) {
      s.playTime += dt
      s.time = (s.time + dt / 74) % 24
      const input = c.tick(dt)
      if (this.car) this.street.drive(dt, input.x, input.z, input.sprint, input.brake)
      else this.walk(dt, input.x, input.z, input.sprint)
      this.race.tick(dt)
      const districtId = district(p.x, p.z)
      if (!s.visited.includes(districtId)) {
        s.visited.push(districtId)
        this.reward(35)
        this.ui.notify(districts[districtId], 'Distrito descubierto   ·   +35 XP')
      }
      if (s.waypoint && dist(p, s.waypoint) < 3) {
        s.waypoint = null
        this.ui.notify('Destino alcanzado', 'Marcador retirado del mapa.')
      }
      this.saveTime += dt
      if (this.saveTime > 6) {
        this.saveTime = 0
        this.save()
      }
    }
    this.aim = ease(this.aim, c.aim && !this.car && !this.construction.on && !this.reload ? 1 : 0, 15, dt)
    this.recoil = ease(this.recoil, 0, 12, dt)
    this.shock = ease(this.shock, 0, 18, dt)
    this.hurtTime = Math.max(0, this.hurtTime - dt)
    if (this.hurtTime === 0) s.shield = Math.min(maxShield(s), s.shield + 10 * dt)
    if (this.reload > 0) {
      this.reload -= dt
      if (this.reload <= 0) {
        const id = s.gun,
          amt = Math.min(guns[id].mag - s.magazines[id], id === 1 ? 12 : s.reserves[id])
        s.magazines[id] += amt
        if (id !== 1) s.reserves[id] -= amt
        this.reload = 0
        this.audio.fx('click')
      }
    }
    this.view.camera(p, this.pitch + this.recoil, this.aim, this.car, this.options.shake ? this.shock : 0)
    this.hero.root.visible = !this.view.hidden
    this.hero.pose(p, dt, this.t, this.aim, s.gun, this.reload, this.pitch)
    this.shadow.visible = this.hero.root.visible
    this.shadow.position.set(p.x, (this.floor || 0) + 0.032, p.z)
    this.shadow.rotation.z = -p.yaw
    this.street.tick(dt)
    this.landmarks.tick(this.t)
    if (this.started) {
      if (c.fire) this.combat.shoot()
      this.combat.tick(dt)
      this.construction.tick(dt)
    }
    this.effects.tick(dt)
  }
  frame(now) {
    const elapsed = clamp((now - this.prev) * 0.001, 0, 0.115)
    this.prev = now
    if (!this.page && !document.hidden) {
      const n = Math.max(1, Math.ceil(elapsed * 50))
      for (let i = 0; i < n && !this.page; i++) this.tick(elapsed / n)
      this.audio.tick(this.combat.active, this.car?.speed ?? null, !!this.dead || !!this.page)
      this.view.draw(this.s.time, this.t)
      this.ui.update(elapsed)
    }
    requestAnimationFrame(this.frame)
  }
}
