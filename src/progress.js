import { spawn, relays, clamp, guns, plans } from './core.js'

const KEY = 'sunset-bay.save.v1',
  OPTIONS = 'sunset-bay.options'
export const upgrades = [
  { name: 'Potencia de fuego', detail: 'Aumenta el daño de todas las armas un 20 %.', cost: 180, max: 5 },
  { name: 'Blindaje', detail: 'Suma 25 puntos al máximo de escudo.', cost: 150, max: 4 },
  { name: 'Vitalidad', detail: 'Suma 20 puntos al máximo de vida.', cost: 130, max: 5 },
  { name: 'Salto doble', detail: 'Salta de nuevo en el aire para ganar altura.', cost: 260, max: 1 },
  { name: 'Ingeniería', detail: 'Las torretas infligen un 35 % más de daño.', cost: 210, max: 3 },
]
export const missions = [
  'Señal perdida',
  'Tormenta eléctrica',
  'Luces del norte',
  'Aguas profundas',
  'Línea de defensa',
  'Último amanecer',
]
export function fresh() {
  return {
    version: 1,
    ...spawn,
    yaw: 0,
    hp: 100,
    shield: 50,
    credits: 250,
    scrap: 24,
    kits: 2,
    gun: 0,
    magazines: [30, 12, 6],
    reserves: [120, 0, 30],
    upgrades: [0, 0, 0, 0, 0],
    xp: 0,
    level: 1,
    kills: 0,
    crates: 0,
    built: 0,
    visited: [4],
    looted: {},
    time: 17.3,
    cleared: 0,
    contracts: 0,
    playTime: 0,
    builds: [],
    cars: [],
    waypoint: null,
    races: 0,
    bestLap: 0,
    tokens: [],
  }
}
export const maxHP = (s) => 100 + s.upgrades[2] * 20
export const maxShield = (s) => 50 + s.upgrades[1] * 25
export const xpGoal = (s) => 150 + (s.level - 1) * 75
export const price = (s, id) => upgrades[id].cost * (s.upgrades[id] + 1)
export function addXP(s, n) {
  s.xp += n
  let levels = 0
  while (s.xp >= xpGoal(s)) {
    s.xp -= xpGoal(s)
    s.level++
    s.credits += 100
    levels++
  }
  return levels
}
export function purchase(s, id) {
  if (id < upgrades.length) {
    if (s.upgrades[id] >= upgrades[id].max || s.credits < price(s, id)) return false
    s.credits -= price(s, id)
    s.upgrades[id]++
    if (id === 1) s.shield = maxShield(s)
    if (id === 2) s.hp = maxHP(s)
  } else {
    if (s.credits < 50) return false
    if (id === 5) {
      s.reserves[0] += 90
      s.reserves[2] += 18
    } else if (id === 6) s.kits += 2
    else if (id === 7) s.scrap += 12
    else return false
    s.credits -= 50
  }
  return true
}
export function restore(raw) {
  const v = JSON.parse(raw)
  const s = fresh()
  if (!v || v.version !== 1) return s
  for (const k of Object.keys(s)) {
    if (typeof s[k] === 'number' && Number.isFinite(v[k])) s[k] = v[k]
  }
  for (const k of ['magazines', 'reserves', 'upgrades']) {
    if (Array.isArray(v[k]) && v[k].length === s[k].length && v[k].every(Number.isFinite)) s[k] = v[k]
  }
  s.upgrades = s.upgrades.map((n, i) => clamp(Math.floor(n), 0, upgrades[i].max))
  s.magazines = s.magazines.map((n, i) => clamp(n, 0, guns[i].mag))
  s.level = Math.max(1, Math.floor(s.level))
  s.gun = clamp(Math.floor(s.gun), 0, s.level >= 2 ? 2 : 1)
  s.hp = clamp(s.hp, 1, maxHP(s))
  s.shield = clamp(s.shield, 0, maxShield(s))
  s.cleared = clamp(Math.floor(s.cleared), 0, relays.length)
  const position = (o) =>
    o && Number.isFinite(o.x) && Number.isFinite(o.z) && Math.abs(o.x) < 165 && Math.abs(o.z) < 165
  if (!position(s)) Object.assign(s, spawn)
  if (Array.isArray(v.visited)) s.visited = v.visited.filter((n) => Number.isInteger(n) && n >= 0 && n < 6)
  if (Array.isArray(v.tokens))
    s.tokens = [...new Set(v.tokens.filter((i) => Number.isInteger(i) && i >= 0 && i < 6))]
  if (v.looted && typeof v.looted === 'object') s.looted = v.looted
  if (position(v.waypoint)) s.waypoint = v.waypoint
  if (Array.isArray(v.builds))
    s.builds = v.builds
      .filter(
        (b) => position(b) && plans[b.idx] && Number.isFinite(b.y) && Number.isInteger(b.rot) && b.hp > 0
      )
      .slice(0, 100)
  if (Array.isArray(v.cars)) s.cars = v.cars.map((c) => (position(c) && Number.isFinite(c.yaw) ? c : null))
  return s
}
export function load() {
  try {
    return restore(localStorage.getItem(KEY))
  } catch {
    return fresh()
  }
}
export function save(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
export function reset() {
  localStorage.removeItem(KEY)
}
export function options() {
  const opts = {
    quality: !matchMedia('(pointer: coarse)').matches,
    sensitivity: 1,
    sound: true,
    music: false,
    shake: true,
  }
  try {
    return Object.assign(opts, JSON.parse(localStorage.getItem(OPTIONS)) || {})
  } catch {
    return opts
  }
}
export function storeOptions(opts) {
  try {
    localStorage.setItem(OPTIONS, JSON.stringify(opts))
  } catch {}
}

export const missionText = (g) =>
  g.race.active
    ? g.race.label
    : g.combat.active
      ? 'Oleada ' +
        Math.max(1, g.combat.wave) +
        '/' +
        g.combat.totalWaves +
        '  ·  ' +
        (g.combat.timer > 0 ? 'Preparando ataque' : 'Drones restantes: ' + g.combat.remaining)
      : 'Activa el nodo de ' + g.target.name
export const missionName = (g) =>
  g.race.active
    ? 'Circuito neón'
    : g.s.cleared === 6
      ? 'Contrato ' + (g.s.contracts + 1)
      : missions[g.s.cleared]
