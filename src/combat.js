import * as T from 'three'
import { clamp, vec, dist, dispose, guns, TAU, random } from './core.js'
import { droneModel } from './models.js'
import { maxShield } from './progress.js'
import { shadow } from './objects.js'

const boltGeometry = new T.BoxGeometry(0.215, 0.218, 0.58)
const boltMaterial = new T.MeshBasicMaterial({ color: 0xff3150 })
export class Combat {
  constructor(game) {
    this.g = game
    this.enemies = []
    this.bolts = []
    this.active = false
    this.wave = 0
    this.timer = 0
    this.delay = 0
    this.grace = 0
    this.r = random(456)
    for (const [x, z] of [
      [-22, 47],
      [48, 66],
      [-53, -15],
      [84, -49],
      [5, -97],
      [-96, 123],
      [112, 49],
      [-121, -94],
      [-143, 24],
      [55, 145],
    ])
      this.spawn(x, z, false, false)
  }
  spawn(x, z, boss, mission) {
    const g = this.g
    const { root, hull } = droneModel(g.scene, boss)
    const size = boss ? 2 : 1,
      hp = boss ? 620 + g.s.contracts * 40 : 70 + Math.min(9, g.s.cleared) * 7
    const pos = root.position
    pos.set(x, boss ? 3.52 : 2.25, z)
    const shade = shadow(g.scene, 1.46 * size, 0.76 * size)
    const e = {
      root,
      hull,
      shade,
      pos,
      home: pos.clone(),
      hp,
      max: hp,
      boss,
      mission,
      size,
      phase: this.r() * TAU,
      delay: 1.4 + this.r() * 2,
      hit: 0,
      alert: false,
    }
    this.enemies.push(e)
    return e
  }
  get remaining() {
    return this.enemies.filter((e) => e.mission).length
  }
  get totalWaves() {
    return this.g.s.cleared === 0 ? 1 : 2
  }
  begin() {
    if (this.active) return
    this.active = true
    this.wave = 0
    this.timer = 0.65
    this.g.ui.notify('Alerta de intrusión', 'Destruye los drones para recuperar el nodo.')
    this.g.audio.fx('level')
  }
  nextWave() {
    const g = this.g,
      center = g.target
    this.wave++
    const count = g.s.cleared === 0 ? 3 : 3 + Math.min(3, Math.floor(g.s.cleared / 2))
    const spots = []
    for (let n = 0; n < 48; n++) {
      const a = (n * TAU) / 48 + this.r() * 0.14,
        rad = 10 + this.r() * 6
      const x = center.x + Math.sin(a) * rad,
        z = center.z - Math.cos(a) * rad
      const pos = vec(x, 2.64, z)
      if (g.solids.query(x, z, 2, 2).some((b) => b.top > 1.55) || spots.some((s) => dist(s, pos) < 4))
        continue
      if (this.visible(pos, vec(center.x, 2.57, center.z))) spots.push(pos)
    }
    const forward = vec(Math.sin(g.p.yaw), 0, -Math.cos(g.p.yaw))
    spots.sort((a, b) => forward.dot(b) - forward.dot(a))
    for (let i = 0; i < count; i++) {
      const p =
        spots[i] || spots[i % spots.length] || vec(center.x + Math.sin(i) * 3, 3, center.z + Math.cos(i) * 3)
      const e = this.spawn(p.x, p.z, i === 0 && this.wave === 2 && g.s.cleared >= 5, true)
      e.alert = true
      g.effects.burst(e.pos, 0xf74362, 7)
    }
    this.timer = 0
    g.ui.notify(
      'Oleada ' + this.wave + ' / ' + this.totalWaves,
      'Los indicadores rojos señalan a los drones.'
    )
  }
  remove(e) {
    const index = this.enemies.indexOf(e)
    if (index < 0) return
    this.enemies.splice(index, 1)
    e.shade.removeFromParent()
    e.hull.material.dispose()
    dispose(e.root)
  }
  clear() {
    for (const e of [...this.enemies]) if (e.mission) this.remove(e)
    for (const b of this.bolts) b.obj.removeFromParent()
    this.bolts = []
    this.active = false
    this.timer = 0
    this.wave = 0
  }
  finish() {
    const g = this.g,
      s = g.s,
      contract = s.cleared >= 6
    this.clear()
    if (contract) s.contracts++
    else s.cleared++
    s.credits += contract ? 300 : 200
    s.scrap += 15
    s.kits++
    s.reserves[0] += 60
    s.reserves[2] += 12
    s.shield = maxShield(s)
    g.reward(180)
    g.audio.fx('level')
    g.ui.notify(
      contract ? 'Contrato cumplido' : 'Nodo recuperado',
      (contract ? '+$300' : '+$200') + '   ·   +15 piezas   ·   +180 XP'
    )
    g.save()
    if (s.cleared === 6 && !contract) g.open('victory')
  }
  visible(a, b, skip = null, skip2 = null) {
    const delta = vec().subVectors(b, a),
      len = delta.length()
    return this.g.solids.ray(a, delta.normalize(), len, skip, skip2).d >= len - 0.05
  }
  closestVisible(pos, limit, skip) {
    let best
    for (const e of this.enemies) {
      const d = pos.distanceTo(e.pos)
      if (d < limit && this.visible(pos, e.pos, skip)) {
        limit = d
        best = e
      }
    }
    return best
  }
  hit(e, amount, crit = false) {
    const g = this.g,
      dmg = Math.round(amount * (crit ? 1.65 : 1))
    e.hp -= dmg
    e.hit = 0.114
    e.alert = true
    g.ui.damage(e.pos, dmg, crit)
    g.ui.mark(e.hp <= 0)
    g.effects.burst(e.pos, 0xff617d, 4)
    if (e.hp > 0) {
      g.audio.fx('hit')
      return
    }
    g.effects.burst(e.pos, 0xfa4b51, e.boss ? 48 : 22, 7)
    g.audio.fx('boom')
    g.s.kills++
    g.s.scrap += e.boss ? 10 : 3
    g.s.credits += e.boss ? 125 : 25
    g.reward(e.boss ? 155 : 45)
    g.ui.pickup(e.boss ? '+125 $   +10 piezas' : '+25 $   +3 piezas')
    this.remove(e)
    if (this.active && this.remaining === 0 && this.wave > 0 && !this.timer) {
      if (this.wave >= this.totalWaves) this.finish()
      else {
        this.timer = 3
        g.ui.notify('Refuerzos en camino', 'Recarga y prepara tus defensas.')
      }
    }
  }
  shoot() {
    const g = this.g,
      s = g.s,
      id = s.gun,
      gun = guns[id]
    if (this.delay > 0 || g.reload > 0 || g.car || g.construction.on || g.dead) return
    if (s.magazines[id] <= 0) {
      g.startReload()
      this.delay = 0.23
      return
    }
    this.delay = gun.delay
    s.magazines[id]--
    g.hero.kick = 1
    g.audio.fx('fire', id)
    const cam = g.view.cam,
      origin = cam.position
    const muzzle = g.view.hidden ? origin.clone() : g.hero.tip.getWorldPosition(vec())
    const shots = id === 2 ? 9 : 1
    for (let i = 0; i < shots; i++) {
      const dir = cam.getWorldDirection(vec())
      const spread = gun.spread * (1 - 0.68 * g.aim)
      if (i !== 0 || id !== 2) {
        dir.x += spread * (Math.random() - 0.5) * 2
        dir.y += spread * (Math.random() - 0.5) * 2
        dir.z += spread * (Math.random() - 0.5) * 2
        dir.normalize()
      }
      const hit = g.solids.ray(origin, dir, gun.range)
      let reach = hit.d,
        enemy,
        crit = false
      if (dir.y < 0) reach = Math.min(reach, -origin.y / dir.y)
      let score = Infinity
      for (const e of this.enemies) {
        const delta = e.pos.clone().sub(origin),
          along = delta.dot(dir)
        if (along < 0 || along > reach + 0.22) continue
        const perp = Math.sqrt(Math.max(0, delta.lengthSq() - along * along))
        const assist = clamp(along * (g.touch ? 0.043 : 0.013), 0.08, g.touch ? 2 : 0.62)
        if (perp > e.size * 0.83 + assist || perp / e.size + 0.012 * along > score) continue
        if (!this.visible(origin, e.pos)) continue
        score = perp / e.size + 0.012 * along
        enemy = e
        crit = perp < 0.245 * e.size
      }
      const end = enemy ? enemy.pos.clone() : origin.clone().addScaledVector(dir, reach)
      const path = end.clone().sub(muzzle),
        len = path.length()
      const blocked = g.solids.ray(muzzle, path.normalize(), len)
      const obstructed = blocked.d < len - 0.19
      if (obstructed) {
        enemy = null
        end.copy(muzzle).addScaledVector(path, blocked.d)
      }
      const ob = obstructed ? blocked.hit : hit.hit
      if (i === 0 || (id === 2 && i % 3 === 0)) g.effects.trace(muzzle, end)
      if (enemy) this.hit(enemy, gun.damage * (1 + s.upgrades[0] * 0.2), crit)
      else if (ob?.kind === 'crate' && (obstructed || Math.abs(hit.d - reach) < 0.1) && ob.owner.root)
        g.street.loot(ob.owner)
      else if (reach < gun.range || obstructed) g.effects.burst(end, 0xffc453, 3)
    }
    g.shock = Math.max(g.shock, id === 2 ? 0.028 : 0.012)
    g.recoil += id === 2 ? 0.054 : 0.012
    if (!s.magazines[id]) g.startReload(true)
  }
  bolt(e, angle = 0) {
    const g = this.g,
      p = g.p,
      obj = new T.Mesh(boltGeometry, boltMaterial)
    obj.position.copy(e.pos)
    const dir = vec(p.x + p.vx * 0.22, p.y + 1.09, p.z + p.vz * 0.22)
      .sub(e.pos)
      .normalize()
    dir.applyAxisAngle(vec(0, 1, 0), angle)
    obj.lookAt(obj.position.clone().add(dir))
    g.scene.add(obj)
    this.bolts.push({
      obj,
      dir,
      life: 4,
      speed: e.boss ? 15 : 10 + Math.min(g.s.cleared, 5),
      dmg: e.boss ? 19 : 8 + g.s.cleared,
    })
    g.audio.fx('bolt')
  }
  tick(dt) {
    const g = this.g,
      p = g.p,
      player = vec(p.x, p.y + 1.11, p.z)
    this.delay -= dt
    this.grace -= dt
    if (this.active && dist(g.target, p) > 65) {
      this.clear()
      g.ui.notify('Fuera de la zona', 'Vuelve al nodo para reiniciar la defensa.')
    }
    if (this.timer > 0) {
      this.timer -= dt
      if (this.timer <= 0) this.nextWave()
    }
    for (const e of [...this.enemies]) {
      const d = dist(e.pos, p)
      e.root.visible = e.shade.visible = d < 80 || e.mission
      if (!e.root.visible) continue
      if (g.car && Math.abs(g.car.speed) > 7 && d < 2.65 && !e.boss) {
        this.hit(e, 220)
        continue
      }
      e.hit -= dt
      e.phase += dt
      e.alert = e.mission || d < 16 || (e.alert && d < 38)
      const target = e.alert ? player : e.home
      const dx = target.x - e.pos.x,
        dz = target.z - e.pos.z,
        a = Math.atan2(dx, dz)
      e.root.rotation.y = a + Math.PI
      e.root.rotation.z = Math.sin(e.phase * 2) * 0.087
      const sees = e.alert && this.visible(e.pos, player, g.car?.box)
      const speed = e.boss ? 2.25 : 3.16
      const forward = e.alert
        ? sees
          ? clamp((d - 9) * 0.5, -0.74, 1)
          : 1
        : Math.min(0.5, dist(e.pos, e.home) * 0.35)
      const lateral = e.alert
        ? sees
          ? 0.74 * Math.cos(e.phase * 1.28)
          : 0.96 * Math.sign(Math.sin(e.phase * 0.57))
        : 0.28
      const nx = e.pos.x + (forward * Math.sin(a) + lateral * Math.cos(a)) * dt * speed
      const nz = e.pos.z + (forward * Math.cos(a) - lateral * Math.sin(a)) * dt * speed
      const blocked = (x, z) =>
        g.solids.query(x, z, 1.3, 1.3).some((b) => b.top > e.pos.y - 0.34 && b.bottom < e.pos.y + 0.3)
      if (!blocked(nx, e.pos.z)) e.pos.x = nx
      if (!blocked(e.pos.x, nz)) e.pos.z = nz
      e.pos.y +=
        (clamp(p.y, 0, 10) * (e.alert ? 1 : 0) +
          (e.boss ? 3.38 : 2.06) +
          0.37 * Math.sin(e.phase * 2.1) -
          e.pos.y) *
        dt *
        3
      e.shade.position.set(e.pos.x, 0.157, e.pos.z)
      if (sees && d < 26 && !g.dead) {
        e.delay -= dt
        if (e.delay <= 0) {
          this.bolt(e)
          if (e.boss) {
            this.bolt(e, 0.16)
            this.bolt(e, -0.16)
          }
          e.delay = (e.boss ? 1.5 : 2.25) + this.r() * 0.71
        }
      }
      e.hull.material.emissive.set(e.hit > 0 ? 0xffdda1 : e.delay < 0.35 && sees ? 0xe12048 : 0x000000)
    }
    this.bolts = this.bolts.filter((b) => {
      b.life -= dt
      const pos = b.obj.position,
        step = b.speed * dt
      const hit = g.solids.ray(pos, b.dir, step, g.car?.box).hit
      pos.addScaledVector(b.dir, step)
      const touch = dist(pos, p) < (g.car ? 1.48 : 0.55) && Math.abs(pos.y - player.y) < 1.07
      if (hit || touch || b.life <= 0 || pos.y < 0) {
        if (hit?.kind === 'build') {
          hit.owner.hp -= b.dmg
          if (hit.owner.hp <= 0) g.construction.remove(hit.owner)
        } else if (!hit && touch && this.grace <= 0) g.hurt(b.dmg)
        g.effects.burst(pos, 0xff4875, 4)
        b.obj.removeFromParent()
        return false
      }
      return true
    })
  }
}
