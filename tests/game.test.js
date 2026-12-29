import { test } from 'node:test'
import assert from 'node:assert/strict'
import { vec, Solids, dist, relays, district, spawn } from '../src/core.js'
import { addXP, price, fresh, restore, purchase, maxHP, maxShield } from '../src/progress.js'

test('El índice espacial no duplica objetos que ocupan varias celdas', () => {
  const world = new Solids()
  const building = world.add(0, 0, 25, 25, 35)
  assert.deepEqual(world.query(2, 3, 80, 80), [building])
  assert.equal(world.query(15, 14, 1, 1).length, 0)
  world.remove(building)
  assert.equal(world.query(0, 0, 1, 1).length, 0)
})
test('Los rayos respetan distancia, altura y cobertura', () => {
  const w = new Solids(),
    o = vec(0, 2, 14),
    dir = vec(0, 0, -1)
  const tower = w.add(0, -3, 6, 6, 25)
  const wall = w.add(0, 4, 4, 1, 2.25, 'build')
  w.add(0, 7, 2, 2, 0.2)
  assert.equal(w.ray(o, dir, 9).hit, null)
  assert.equal(w.ray(o, dir, 25).d, 9.5)
  assert.equal(w.ray(o, dir, 25).hit, wall)
  assert.equal(w.ray(o, dir, 25, wall).hit, tower)
  assert.equal(w.ray(o, dir.clone().negate(), 25).hit, null)
  assert.equal(w.ray(vec(0, 20, 0), vec(0, -1, 0), 40).d, 0)
})
test('El progreso acumula XP, supera varios niveles y mantiene el sobrante', () => {
  const s = fresh()
  assert.equal(addXP(s, 392), 2)
  assert.equal(s.level, 3)
  assert.equal(s.xp, 17)
  assert.equal(s.credits, 450)
})
test('La tienda aplica costes, límites y mejoras permanentes', () => {
  const s = fresh()
  assert.equal(purchase(s, 3), false)
  assert.equal(purchase(s, 1), true)
  assert.equal(s.shield, maxShield(s))
  assert.equal(s.credits, 100)
  assert.equal(price(s, 1), 300)
  assert.equal(purchase(s, 1), false)
  s.credits = 20000
  for (let i = 0; i < 5; i++) assert.equal(purchase(s, 2), true)
  assert.equal(maxHP(s), 200)
  assert.equal(purchase(s, 2), false)
  assert.equal(purchase(s, 7), true)
  assert.equal(s.scrap, 36)
})
test('Una partida conserva estructuras y valida límites al restaurar', () => {
  const s = fresh()
  s.builds = [{ x: 0, z: 0, y: 0, idx: 1, rot: -1, hp: 250 }]
  s.waypoint = { x: 100, z: -8 }
  s.gun = 2
  s.level = 2
  assert.deepEqual(restore(JSON.stringify(s)), s)
  assert.deepEqual(restore(null), fresh())
  const bad = restore(
    JSON.stringify({ ...s, gun: 11, cleared: 233, x: -480, builds: [{}], magazines: [-2, 83, 48] })
  )
  assert.equal(bad.cleared, 6)
  assert.deepEqual(bad.builds, [])
  assert.equal(bad.x, spawn.x)
  assert.deepEqual(bad.magazines, [0, 12, 6])
})
test('Seis objetivos distintos, primer nodo accesible a pie desde el inicio', () => {
  assert.equal(relays.length, 6)
  assert.equal(district(spawn.x, spawn.z), 4)
  assert.ok(dist(spawn, relays[0]) < 50)
  assert.equal(new Set(relays.map((p) => p.name)).size, 6)
})
