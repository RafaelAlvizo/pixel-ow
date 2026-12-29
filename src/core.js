import * as T from 'three'

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const ease = (a, b, n, dt) => a + (b - a) * (1 - Math.exp(-n * dt))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const TAU = Math.PI * 2
export const vec = (x, y, z) => new T.Vector3(x, y, z)
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
export function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  ctx.imageSmoothingEnabled = false
  return ctx
}

const colors = new Map()
function rgb(value) {
  if (!colors.has(value)) colors.set(value, new T.Color(value))
  return colors.get(value)
}

// Each city chunk is a single indexed mesh. Faces share one material and
// store their color and the small amount of baked ambient shade per vertex.
const cube = new T.BoxGeometry()
const normals = cube.attributes.normal.array
const verts = cube.attributes.position.array
const faces = cube.index.array
export const paint = new T.MeshLambertMaterial({ vertexColors: true })
export const unlit = new T.MeshBasicMaterial({ vertexColors: true })
export class Batch {
  constructor() {
    this.xyz = []
    this.n = []
    this.c = []
    this.i = []
    this.at()
  }
  at(x = 0, y = 0, z = 0, angle = 0) {
    this.x = x
    this.y = y
    this.z = z
    this.cos = Math.cos(angle)
    this.sin = Math.sin(angle)
    return this
  }
  box(x, y, z, w, h, d, color, rot = 0, shade = 1, tilt = 0) {
    const base = this.xyz.length / 3
    const col = rgb(color)
    const ox = this.x + x * this.cos + z * this.sin,
      oz = this.z + z * this.cos - x * this.sin,
      oy = this.y + y
    const cs = Math.cos(rot),
      sn = Math.sin(rot)
    const a = this.cos * cs - this.sin * sn,
      b = this.sin * cs + this.cos * sn
    const ca = Math.cos(tilt),
      sa = Math.sin(tilt)
    for (let j = 0; j < 72; j += 3) {
      const vy = verts[j + 1] * h,
        vz = verts[j + 2] * d
      const px = verts[j] * w,
        py = vy * ca - vz * sa,
        pz = vy * sa + vz * ca
      this.xyz.push(ox + px * a + pz * b, oy + py, oz + pz * a - px * b)
      const nx = normals[j],
        ny = normals[j + 1] * ca - normals[j + 2] * sa,
        nz = normals[j + 2] * ca + normals[j + 1] * sa
      this.n.push(nx * a + nz * b, ny, nz * a - nx * b)
      const ao = shade * (verts[j + 1] > 0 ? 1 : 0.86)
      this.c.push(col.r * ao, col.g * ao, col.b * ao)
    }
    for (let j = 0; j < 36; j++) this.i.push(faces[j] + base)
    return this
  }
  // Thin details on horizontal surfaces only need one quad.
  tile(x, y, z, w, d, color, shade = 1) {
    const base = this.xyz.length / 3,
      col = rgb(color)
    for (let i = 0; i < 4; i++) {
      const px = x + ((i % 2) - 0.5) * w,
        pz = z + ((i >> 1) - 0.5) * d
      this.xyz.push(
        this.x + px * this.cos + pz * this.sin,
        this.y + y,
        this.z + pz * this.cos - px * this.sin
      )
      this.n.push(0, 1, 0)
      this.c.push(col.r * shade, col.g * shade, col.b * shade)
    }
    this.i.push(base, base + 2, base + 1, base + 1, base + 2, base + 3)
    return this
  }
  mesh(parent, mat = paint, shadows = true) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    geo.setIndex(this.i)
    geo.computeBoundingBox()
    const m = new T.Mesh(geo, mat)
    m.castShadow = shadows
    m.receiveShadow = true
    if (parent) parent.add(m)
    return m
  }
}

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
export function dispose(obj) {
  obj.removeFromParent()
  obj.traverse((o) => {
    if (o.geometry && !o.userData.shared) o.geometry.dispose()
  })
}

export const GRID = 48,
  EDGE = 165
export const district = (x, z) => (z < -48 ? 0 : z < 48 ? 2 : 4) + (x > 20 ? 1 : 0)
export const districts = [
  'Puerto Índigo',
  'Costa Norte',
  'Distrito Central',
  'Solar Plaza',
  'Bahía Sur',
  'Malecón Este',
]
export const spawn = { x: -0.6, z: 82 }
export const relays = [
  { x: 9.4, z: 39, name: 'Solar Plaza' },
  { x: 105, z: 9, name: 'Mercado del Este' },
  { x: 57, z: -87, name: 'Costa Norte' },
  { x: -87, z: -57, name: 'Puerto Índigo' },
  { x: -105, z: 57, name: 'Parque Aurora' },
  { x: 39, z: 105, name: 'Malecón Este' },
]
export const guns = [
  {
    name: 'VX-4',
    type: 'Fusil de asalto',
    mag: 30,
    damage: 25,
    delay: 0.108,
    reload: 1.5,
    spread: 0.009,
    range: 110,
  },
  { name: 'K-9', type: 'Pistola', mag: 12, damage: 34, delay: 0.24, reload: 1.08, spread: 0.006, range: 85 },
  { name: 'M-12', type: 'Escopeta', mag: 6, damage: 18, delay: 0.68, reload: 1.82, spread: 0.095, range: 30 },
]
export const plans = [
  { name: 'Barrera', w: 3.4, h: 2.25, d: 0.42, cost: 4, hp: 420 },
  { name: 'Escalera', w: 3.4, h: 2.25, d: 3.4, cost: 6, hp: 300 },
  { name: 'Torreta', w: 1.45, h: 1.7, d: 1.45, cost: 12, hp: 260 },
  { name: 'Botiquín de campo', w: 2.4, h: 0.18, d: 2.4, cost: 10, hp: 190 },
]

// Slab intersection, also used to prevent shooting through cover and
// to shorten the camera boom in narrow alleys.
export function intersect(origin, dir, b, limit) {
  let lo = 0,
    hi = limit
  for (const k of ['x', 'y', 'z']) {
    const span = b[k === 'x' ? 'w' : k === 'y' ? 'h' : 'd'] * 0.5
    const diff = b[k] - origin[k]
    if (Math.abs(dir[k]) < 0.000001) {
      if (Math.abs(diff) > span) return limit
    } else {
      const a = (diff - span) / dir[k],
        c = (diff + span) / dir[k]
      lo = Math.max(lo, Math.min(a, c))
      hi = Math.min(hi, Math.max(a, c))
      if (hi < lo) return limit
    }
  }
  return lo
}

export class Solids {
  constructor() {
    this.cells = new Map()
    this.all = new Set()
    this.stamp = 0
  }
  visit(x, z, w, d, callback) {
    const x2 = Math.floor((x + w / 2) / 12),
      z2 = Math.floor((z + d / 2) / 12)
    for (let i = Math.floor((x - w / 2) / 12); i <= x2; i++)
      for (let j = Math.floor((z - d / 2) / 12); j <= z2; j++) callback(i * 1000 + j)
  }
  add(x, z, w, d, h, kind = 'prop', base = 0, owner = null) {
    const b = { x, z, w, d, h, y: base + h / 2, kind, owner, top: base + h, bottom: base }
    this.all.add(b)
    this.visit(x, z, w, d, (k) => {
      if (!this.cells.has(k)) this.cells.set(k, new Set())
      this.cells.get(k).add(b)
    })
    return b
  }
  remove(b) {
    if (!b) return
    this.all.delete(b)
    this.visit(b.x, b.z, b.w, b.d, (k) => this.cells.get(k)?.delete(b))
  }
  query(x, z, w, d) {
    const out = [],
      stamp = ++this.stamp
    this.visit(x, z, w, d, (k) => {
      this.cells.get(k)?.forEach((b) => {
        if (b.stamp === stamp) return
        b.stamp = stamp
        if (Math.abs(x - b.x) * 2 < w + b.w && Math.abs(z - b.z) * 2 < d + b.d) out.push(b)
      })
    })
    return out
  }
  ray(origin, dir, limit, skip = null, skip2 = null) {
    const dx = dir.x * limit,
      dz = dir.z * limit
    let d = limit,
      hit = null
    for (const b of this.query(
      origin.x + dx / 2,
      origin.z + dz / 2,
      Math.abs(dx) + 0.01,
      Math.abs(dz) + 0.01
    )) {
      if (b === skip || b === skip2 || (skip && skip === b.owner)) continue
      const next = intersect(origin, dir, b, d)
      if (next < d) {
        d = next
        hit = b
      }
    }
    return { d, hit }
  }
}
