import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

// Run against Vite's development build. The game object is never exported in production.
const server = await createServer({ server: { host: '127.0.0.1', port: 5198 } })
await server.listen()
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1060, height: 640 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.stack)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => window.game?.ui)
  await page.waitForSelector('#loading', { state: 'detached' })
  await page.keyboard.press('m')
  await page.click('#bigMap', { position: { x: 70, y: 140 } })
  assert.ok(await page.evaluate(() => !!game.s.waypoint))
  await page.click('[data-tab="shop"]')
  await page.click('[data-upgrade="1"]')
  assert.equal(await page.evaluate(() => game.s.shield), 75)
  await page.reload()
  await page.waitForFunction(() => window.game?.ui)
  assert.equal(await page.evaluate(() => game.s.shield), 75)
  console.log('Mapa, taller y persistencia correctos')
  await page.mouse.click(520, 320)
  await page.waitForFunction(() => game.controls.locked || game.controls.fallback)
  await page.mouse.click(520, 320)
  await page.waitForFunction(() => game.s.magazines[0] < 30)
  await page.keyboard.press('r')
  await page.waitForFunction(() => game.s.magazines[0] === 30)
  await page.keyboard.down('w')
  await page.waitForFunction(() => game.p.z < 81)
  await page.keyboard.up('w')
  await page.keyboard.press('Space')
  await page.waitForFunction(() => game.p.y > 0.15)
  await page.keyboard.press('p')
  await page.waitForSelector('#menu section')
  console.log('Entrada, disparos, recarga, salto y pausa correctos')
  const result = await page.evaluate(() => {
    const g = game,
      p = g.p,
      s = g.s,
      c = g.construction
    const assert = (cond, msg) => {
      if (!cond) throw Error(msg)
    }
    g.page = ''
    g.ui.menu.hide()
    g.controls.reset()
    g.started = true
    const advance = (n) => {
      for (let i = 0; i < n; i++) g.tick(1 / 60)
    }
    function go(x, z, yaw = 0) {
      Object.assign(p, { x, z, yaw, vx: 0, vz: 0, vy: 0, ground: true, y: 0, jumps: 0 })
      g.pitch = -0.094
      g.placePlayer()
      advance(2)
    }
    go(-4.6, 71)
    g.interact()
    assert(s.crates === 1, 'No se recogió la caja de la avenida')
    go(4.2, 76)
    g.street.toggle()
    assert(!!g.car, 'No se pudo entrar al vehículo')
    g.controls.keys.add('KeyW')
    advance(70)
    g.controls.reset()
    assert(p.z < 68, 'El auto no avanzó')
    g.street.toggle()
    assert(!g.car, 'No se pudo salir del vehículo')
    go(0, 80)
    c.toggle()
    c.idx = 0
    c.place()
    assert(c.items.length === 1, 'No se levantó la barrera')
    const credits = s.scrap
    c.place()
    assert(s.scrap === credits, 'Se pudo construir dos veces en el mismo punto')
    g.controls.keys.add('KeyW')
    advance(83)
    g.controls.reset()
    assert(p.z > 75.9, 'Se atravesó una barrera')
    c.remove(c.items[0], true)
    assert(s.scrap === credits + 3, 'Fallo en el reembolso')
    go(0, 80)
    c.idx = 1
    c.place()
    g.controls.keys.add('KeyW')
    let height = 0
    for (let i = 0; i < 100; i++) {
      advance(1)
      height = Math.max(height, p.y)
    }
    assert(height > 2.18, 'No subió la escalera, altura ' + height)
    g.controls.reset()
    go(3.2, 82)
    c.idx = 3
    c.place()
    const pad = c.items.at(-1)
    assert(pad.idx === 3, 'No se instaló el puesto médico')
    go(pad.x, pad.z)
    s.hp = 70
    advance(62)
    assert(s.hp > 79, 'El puesto no curó')
    go(-2, 82)
    c.idx = 2
    c.place()
    assert(c.items.at(-1).idx === 2, 'No se instaló la torreta')
    c.stop()
    const e = g.combat.spawn(-2, 70, false, false)
    advance(105)
    assert(e.hp < e.max, 'Torreta sin disparar')
    s.hp = 100
    g.hurt(300)
    assert(g.dead > 0, 'El personaje no cayó')
    advance(221)
    assert(!g.dead && s.hp === 100, 'No se pudo reaparecer')
    return { cajas: s.crates, estructuras: s.built, altura: height }
  })
  console.log('Cajas, conducción, construcción, daño y reaparición', result)
  const extra = await page.evaluate(() => {
    const g = game,
      s = g.s,
      p = g.p
    const car = g.street.cars[0]
    Object.assign(p, { x: car.x + 1.6, z: car.z, y: 0 })
    g.street.toggle()
    g.race.toggle()
    if (!g.race.active) throw Error('No se pudo entrar a la carrera')
    const before = s.credits
    for (let i = 0; i < 12; i++) {
      Object.assign(p, g.race.target)
      g.race.tick(4)
    }
    if (g.race.active || s.credits - before < 250 || s.bestLap !== 48)
      throw Error('Falló el registro de carrera')
    Object.assign(p, { x: car.x, z: car.z })
    g.street.toggle()
    for (const coin of g.landmarks.coins) {
      const { x, z } = coin.position
      if (g.solids.query(x, z, 0.71, 0.71).some((b) => b.top > 0.4))
        throw Error('Ficha bloqueada en ' + x + ',' + z)
      Object.assign(p, { x, z, y: 0 })
      g.landmarks.tick(0)
    }
    if (s.tokens.length !== 6) throw Error('Faltan fichas')
    return { gates: g.race.route.length, coins: s.tokens.length }
  })
  console.log('Contrarreloj y coleccionables', extra)
  const campaign = await page.evaluate(() => {
    const g = game,
      s = g.s,
      p = g.p
    const report = []
    const tick = () => g.tick(1 / 60)
    for (let i = 0; i < 6; i++) {
      const target = g.target
      const start = [
        [-1.8, 1.3],
        [0, 2],
        [0, -2],
        [2, 0],
        [-2, 0],
      ].find(([x, z]) => !g.solids.query(target.x + x, target.z + z, 0.8, 0.8).some((b) => b.top > 0.4))
      if (!start) throw Error('Acceso bloqueado en ' + target.name)
      Object.assign(p, { x: target.x + start[0], z: target.z + start[1], yaw: -0.9, vy: 0, vx: 0, vz: 0 })
      g.placePlayer()
      g.interact()
      if (!g.combat.active) throw Error('No se pudo iniciar el nodo ' + i)
      let shots = 0
      for (let frame = 0; frame < 2700 && g.combat.active; frame++) {
        const foe = g.combat.enemies.find((e) => e.mission)
        if (foe) {
          // Align a virtual player's crosshair with an enemy. All shots still
          // pass through the normal spread, cover and magazine checks.
          const dx = foe.pos.x - p.x,
            dz = foe.pos.z - p.z,
            len = Math.hypot(dx, dz)
          p.yaw = Math.atan2(dx, -dz) - Math.asin(Math.min(0.98, 0.98 / len))
          g.pitch = Math.atan2(foe.pos.y - p.y - 1.84, len)
          if (frame % 121 === 0) {
            if (frame % 242 === 0) g.controls.keys.add('KeyA')
            else g.controls.keys.add('KeyD')
          }
          if (frame % 121 === 18) g.controls.reset()
        }
        tick()
        if (foe && !g.reload && g.combat.delay <= 0) {
          if (!s.magazines[0] && !s.reserves[0]) g.equip(1)
          g.combat.shoot()
          shots++
        }
        if (g.dead) break
      }
      g.controls.reset()
      report.push({ node: i + 1, completed: s.cleared, hp: s.hp, shots, kills: s.kills })
      if (s.cleared !== i + 1) {
        return {
          failed: i + 1,
          report,
          p,
          remaining: g.combat.enemies.filter((e) => e.mission).map((e) => [e.pos.toArray(), e.hp]),
          dead: g.dead,
        }
      }
    }
    return { report, menu: g.page }
  })
  console.log('Campaña', JSON.stringify(campaign))
  assert.equal(campaign.menu, 'victory')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
