import * as T from 'three'
import { Batch, unlit, GRID, EDGE, random, canvas, TAU, relays, group, dist } from './core.js'

const shops = [
  'BAY MART',
  'ARCADE',
  'DISCOS',
  'NOVA',
  'CLUB 86',
  'MIRAGE',
  'SURF',
  'CAFÉ',
  'PIZZA',
  'VOLT',
  'OASIS',
  'AUTOS',
]
const large = ['HOTEL', 'SOL', 'NEON', 'BAR', 'PLAY', 'VISTA', 'HOTEL', 'SKY', 'LUNA']
const palettes = [
  [0xf19589, 0xffc696, 0x664475, 0x4d4481, 0xff4470],
  [0x66d3c4, 0xf8f0d4, 0x315974, 0x37789a, 0x13ffdc],
  [0xb3a3e9, 0xffd6bf, 0x494473, 0x6d66ab, 0xff70f5],
  [0xffcc87, 0xfff2c4, 0x7f5364, 0x366880, 0xff6349],
  [0x719ede, 0xa1e9fb, 0x394775, 0x415887, 0x57faff],
  [0xdf779c, 0xffbcad, 0x744069, 0x61437b, 0xff438d],
]
const signCache = new Map()
function sign(parent, x, y, z, rot, w, h, text, ink, bg, vertical = false) {
  const key = [text, ink, bg, vertical].join('-')
  let mat = signCache.get(key)
  if (!mat) {
    const c = canvas(
      vertical ? 24 : Math.max(70, text.length * 13 + 10),
      vertical ? 15 * text.length + 8 : 25
    )
    const { width: W, height: H } = c.canvas
    c.fillStyle = bg
    c.fillRect(0, 0, W, H)
    c.fillStyle = ink
    c.fillRect(1, 1, W - 2, H - 2)
    c.fillStyle = bg
    c.fillRect(2, 2, W - 4, H - 4)
    c.fillStyle = ink
    c.textAlign = 'center'
    c.font = '13px "Press Start 2P"'
    if (vertical) [...text].forEach((s, i) => c.fillText(s, 12, i * 15 + 17))
    else c.fillText(text, W / 2, 19)
    const tex = new T.CanvasTexture(c.canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.minFilter = T.NearestMipmapNearestFilter
    tex.magFilter = T.NearestFilter
    mat = new T.MeshBasicMaterial({ map: tex })
    signCache.set(key, mat)
  }
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat)
  mesh.position.set(x, y, z)
  mesh.rotation.y = rot
  parent.add(mesh)
}
const trunk = [0x86504d, 0x694054, 0x9c6052]
const leaves = [0x207b69, 0x10af79, 0x40cd71, 0x0d665e, 0x8ad959]
function palm(b, x, z, h, r, solids) {
  const lean = (r() - 0.5) * 0.85
  const segs = Math.floor(h / 0.43)
  b.at(x, 0, z)
  for (let j = 0; j < segs; j++) {
    const w = 0.32 + 0.15 * (1 - j / segs) + (j % 4 === 0 ? 0.055 : 0)
    b.box((j * lean) / segs, (h * (j + 0.5)) / segs, 0, w, h / segs + 0.01, w, trunk[j % 3])
  }
  b.box(lean, h, 0, 0.8, 0.74, 0.8, 0x594142)
  b.box(lean - 0.29, h - 0.12, 0.26, 0.32, 0.38, 0.37, 0xa47036)
  for (let i = 0; i < 11; i++) {
    const a = (i * TAU) / 11 + r() * 0.25,
      top = i % 2 === 0
    b.at(x + lean, h, z, a)
    const scale = (top ? 0.79 : 1) * (0.78 + r() * 0.42)
    const color = top ? 2 : 1
    const sy = top ? 0.64 : 0
    b.box(0, 0.17 + sy * 0.5, 0.46, 0.64, 0.41 + sy * 0.7, 1.06, leaves[color])
    b.box(0, 0.32 + sy, 1.36 * scale, 0.87, 0.34, 1.1 * scale, leaves[color])
    b.box(0, 0.26 + sy, 2.06 * scale, 0.94, 0.31, 0.72 * scale, leaves[color - 1])
    b.box(0.05, 0.02 + sy, 2.62 * scale, 0.65, 0.38, 0.65 * scale, leaves[color])
    b.box(0.05, -0.32 + sy, 2.98 * scale, 0.44, 0.45, 0.4 * scale, leaves[color - 1])
    if (!top) b.box(0.05, -0.71, 3.09 * scale, 0.28, 0.46, 0.24, leaves[3])
    if (i % 3 === 0) b.box(-0.24, 0.49 + sy, 1.36 * scale, 0.25, 0.12, 1.02 * scale, leaves[4])
  }
  b.at()
  solids.add(x, z, 0.44, 0.44, h)
}
function planter(b, x, z, rot, r, solids, len = 3.2) {
  b.at(x, 0, z, rot)
  b.box(0, 0.23, 0, len, 0.46, 1, 0xad8390).box(0, 0.46, 0, len + 0.1, 0.13, 1.1, 0xffdcc0)
  b.box(0, 0.72, 0, len, 0.5, 0.95, 0x16685e)
  for (let j = 0; j < Math.floor(len * 3); j++) {
    b.box(
      (r() - 0.5) * len,
      0.87,
      (r() - 0.5) * 0.74,
      0.43,
      0.33 + r() * 0.4,
      0.5,
      leaves[1 + Math.floor(r() * 2)]
    )
    if (j % 2)
      b.box((r() - 0.5) * len, 1.14, (r() - 0.5) * 0.7, 0.21, 0.17, 0.25, r() > 0.3 ? 0xff517e : 0xffbe38)
  }
  b.at()
  solids.add(x, z, rot ? 1 : len, rot ? len : 1, 1)
}

function lamp(b, lights, x, z, dir, solids, traffic = false) {
  b.at(x, 0, z, dir)
  lights.at(x, 0, z, dir)
  const h = traffic ? 5.4 : 5.8
  b.box(0, 0.45, 0, 0.35, 0.9, 0.35, 0x343352)
  b.box(0, h * 0.5, 0, 0.17, h, 0.17, 0x454064)
  b.box(0, 1, 0, 0.22, 0.14, 0.22, 0xf9ac64)
  if (traffic) {
    b.box(0, h, 2.7, 0.17, 0.19, 5.65, 0x393756)
    for (const dz of [1.6, 4.9]) {
      b.box(0, h - 0.53, dz, 0.34, 1.26, 0.55, 0xe89239)
      b.box(0.18, h - 0.53, dz, 0.13, 1.17, 0.47, 0x272540)
      for (let j = 0; j < 3; j++)
        lights.box(0.25, h - 0.19 - j * 0.34, dz, 0.06, 0.245, 0.26, [0xff3958, 0x965533, 0x246559][j])
    }
    b.box(0.19, h - 1.7, 0, 0.3, 0.78, 0.44, 0x252241)
    lights.box(0.19, h - 1.57, 0.23, 0.21, 0.2, 0.06, 0x2affbc)
  } else {
    b.box(0, h, 0.85, 0.16, 0.17, 1.87, 0x454064)
    b.box(0, h - 0.045, 1.81, 0.52, 0.23, 1.22, 0x363354)
    lights.box(0, h - 0.17, 1.81, 0.4, 0.09, 1, 0xffefae)
    b.box(0.12, h - 1.59, 0, 0.05, 2.04, 0.74, 0xe44879)
    b.box(0.16, h - 1.94, 0, 0.08, 0.12, 0.74, 0xffba51)
    b.box(0.16, h - 2.16, 0, 0.08, 0.1, 0.74, 0xffd89d)
  }
  solids.add(x, z, 0.29, 0.29, h)
  b.at()
  lights.at()
}

function streetBlock(city, i, j) {
  const { solids, scene, r } = city
  const X = i * GRID + 24,
    Z = j * GRID + 24
  const park = [
    [-2, 1],
    [1, -2],
    [-1, 0],
    [2, 1],
    [-3, -2],
    [0, 2],
  ].some(([a, b]) => a === i && b === j)
  const special = j === 1 && (i === -1 || i === 0)
  const groupNear = group(scene),
    facade = new Batch(),
    b = new Batch(),
    glow = new Batch()
  city.chunks.push({ x: X, z: Z, group: groupNear })
  const edge = 16.8
  b.box(X, 0.028, Z, edge * 2, 0.15, edge * 2, 0xc3959d)
  b.tile(X, 0.105, Z, edge * 2 - 0.6, edge * 2 - 0.6, 0xe8beaf)
  solids.add(X, Z, edge * 2, edge * 2, 0.106, 'curb')
  for (let side = 0; side < 4; side++) {
    const a = side * Math.PI * 0.5,
      sx = Math.sin(a),
      sz = Math.cos(a)
    b.at(X, 0, Z, a)
    for (let u = -16; u <= 16; u += 2) {
      b.tile(u, 0.109, 15, 0.028, 3.25, 0xa17c92)
      b.tile(u, 0.111, 16.6, 1.95, 0.37, Math.abs(u) > 12 ? 0xf47769 : 0xf3cdb3)
      b.tile(u, 0.113, 13 + r() * 3, 0.18 + r() * 0.38, 0.11, 0xd7afa2)
    }
    b.tile(0, 0.11, 16.25, 33, 0.03, 0xae8195)
    const at = (u, v) => [X + sz * u + sx * v, Z + sz * v - sx * u]
    const front = special && ((i === -1 && side === 1) || (i === 0 && side === 3))
    const treePos = front ? (i === -1 ? [-4.6, 11] : [-12, -0.8, 12]) : [-9, 8]
    for (const t of treePos) {
      const [px, pz] = at(t, 15.18)
      if (relays.some((p) => dist(p, { x: px, z: pz }) < 2.6)) continue
      b.at()
      b.tile(px, 0.119, pz, 1.52, 1.52, 0x845866)
      palm(b, px, pz, front ? (i === -1 ? 6.4 : 5.9) : 4.5 + r() * 3.1, r, solids)
    }
    const [lx, lz] = at(front ? 5 : 0, 16.12)
    if (!front || i === -1) lamp(b, glow, lx, lz, a, solids)
    const [tx, tz] = at(15.3, 15.98)
    if ((i !== -3 && j !== -3) || side % 2 === 1) lamp(b, glow, tx, tz, a, solids, true)
    const [px, pz] = at(front ? 8 : 4, 15.46)
    if (!relays.some((p) => dist(p, { x: px, z: pz }) < 2.8))
      planter(b, px, pz, side % 2 ? Math.PI * 0.5 : 0, r, solids)
    const [fx, fz] = at(-12.8, 15.84)
    b.at(fx, 0.11, fz, a)
    if (side % 2) {
      b.box(0, 0.35, 0, 0.42, 0.7, 0.42, 0xe84b49).box(0, 0.78, 0, 0.49, 0.15, 0.49, 0xff8056)
      b.box(0, 0.92, 0, 0.25, 0.15, 0.25, 0xf04c44).box(0, 0.47, 0, 0.73, 0.2, 0.21, 0x964152)
    } else {
      b.box(0, 0.52, 0, 0.66, 1, 0.62, 0x2a626e).box(0, 1.09, 0, 0.73, 0.18, 0.72, 0x26425c)
      b.box(0, 0.87, 0.32, 0.48, 0.19, 0.04, 0x262339)
    }
  }
  b.at()
  if (park) {
    city.parks.push({ x: X, z: Z })
    b.tile(X, 0.13, Z, 26.5, 26.5, 0x65b769)
    b.tile(X, 0.14, Z, 26.6, 3.4, 0xf1c68b)
    b.tile(X, 0.15, Z, 3.4, 26.6, 0xf1c68b)
    for (let n = 0; n < 4; n++) {
      const x = X + (n % 2 ? 7 : -7),
        z = Z + (n < 2 ? 7 : -7)
      palm(b, x, z, 5 + r() * 3, r, solids)
      planter(b, x, z + 2.1, 0, r, solids, 5)
    }
    b.box(X, 0.4, Z, 7, 0.63, 7, 0xffdab7)
    b.tile(X, 0.73, Z, 6.5, 6.5, 0x38daf4)
    b.box(X, 1.68, Z, 1.5, 2, 1.5, 0xe29ca1)
    glow.box(X, 3.1, Z, 1.7, 1.6, 1.7, 0xffbb39, 0.78)
    solids.add(X, Z, 7, 7, 0.71)
    solids.add(X, Z, 1.6, 1.6, 4)
  } else {
    const towers = special ? false : r() > 0.46
    const style = special ? (i === -1 ? 0 : 1) : Math.floor(r() * palettes.length)
    const [wall, trim, deep, glass, neon] = palettes[style]
    let floors = special ? (i === -1 ? 4 : 3) : towers ? 7 + Math.floor(r() * 8) : 1 + Math.floor(r() * 5)
    if (i === -1 && j === -1) floors = 5
    const roof = 4 + 3 * floors
    facade.box(X, roof / 2, Z, 25.5, roof, 25.5, wall)
    facade.box(X, roof, Z, 26.3, 0.5, 26.3, trim)
    facade.box(X, roof + 0.32, Z, 25.3, 0.18, 25.3, deep)
    facade.box(X, roof + 1.3, Z, 8, 2.4, 6, wall)
    facade.box(X, roof + 2.5, Z, 8.7, 0.22, 6.6, trim)
    facade.box(X + 2, roof + 4, Z, 0.18, 6, 0.18, deep)
    glow.box(X + 2, roof + 7, Z, 0.35, 0.44, 0.35, 0xff3159)
    solids.add(X, Z, 25.6, 25.6, roof + 0.23, 'building')
    for (let side = 0; side < 4; side++) {
      const a = side * Math.PI * 0.5,
        sx = Math.sin(a),
        sz = Math.cos(a)
      const front = special && ((i === -1 && side === 1) || (i === 0 && side === 3))
      facade.at(X, 0, Z, a)
      b.at(X, 0, Z, a)
      glow.at(X, 0, Z, a)
      for (let f = 0; f < floors; f++) {
        const y = 5.62 + f * 3
        facade.box(0, y, 12.785, 24, 0.1 + (towers ? 2.38 : 1.78), 0.15, glass)
        if (towers) {
          facade.box(0, y - 1.29, 12.88, 25.88, 0.28, 0.38, deep)
          if (f % 4 === 1) facade.box(0, y + 1.4, 12.96, 26.1, 0.22, 0.42, trim)
        }
        for (let m = -11; m <= 11; m += 2) {
          if (m % 4 === -3 || m % 4 === 1 || (towers && m % 4 === -1))
            b.box(m, y, 12.9, towers ? 0.19 : 0.61, 2.48, 0.28, towers ? deep : wall)
          if (r() < 0.24)
            glow.box(m + 0.84, y + 0.13, 12.88, 1.28, 1.42, 0.036, r() > 0.46 ? 0xffcc80 : 0xff9a78)
          else if (r() > 0.56) b.box(m + 0.75, y + 0.45, 12.89, 1.18, 0.15, 0.07, 0x82bad1)
        }
        if (!towers) {
          facade.box(0, y - 1.04, 13.04, 26.2, 0.22, 0.71, trim)
          for (let m = -9; m <= 9; m += 6) {
            b.box(m, y - 0.99, 13.37, 4, 0.18, 1.22, trim)
            b.box(m, y - 0.61, 13.93, 4, 0.58, 0.14, deep)
            b.box(m, y - 0.24, 13.95, 4.08, 0.13, 0.16, trim)
            if (r() > 0.66) b.box(m + 0.8, y - 0.27, 13.67, 1.51, 0.43, 0.52, 0x28a578)
          }
        }
      }
      facade.box(0, 2.03, 12.8, 25.55, 4, 0.29, deep)
      b.box(0, 1.68, 13.01, 25.5, 2.81, 0.16, 0x2f365c)
      b.box(0, 0.4, 13.14, 25.55, 0.57, 0.24, wall)
      for (let t = -12; t <= 12; t += 2) {
        const pillar = t % 6 === 0
        b.box(t, 1.9, 13.19, pillar ? 0.48 : 0.1, 3.66, pillar ? 0.68 : 0.12, pillar ? trim : deep)
        if (!pillar) {
          b.box(t - 0.3, 1.76, 13.11, 1.2, 1.99, 0.06, 0x475981)
          glow.box(t - 0.34, 2.44, 13.17, 1.24, 0.14, 0.05, neon)
          b.box(t, 0.97, 13.19, 1.86, 0.38, 0.06, 0x734573)
        }
      }
      b.box(0, 3.68, 13.46, 26.9, 0.62, 1.84, deep)
      b.box(0, 4.01, 13.51, 26.98, 0.12, 1.91, trim)
      glow.box(0, 3.84, 14.4, 26, 0.095, 0.075, neon)
      for (let n = 0; n < 14; n++) {
        b.box(2 + n * 0.68, 3.09, 13.93, 0.68, 0.16, 1.92, n % 2 ? trim : neon, 0, 1, 0.21)
        b.box(2 + n * 0.68, 2.76, 14.82, 0.68, 0.34, 0.11, n % 2 ? trim : neon)
      }
      const name = front ? (i === -1 ? 'SUNSET' : 'ARCADE') : shops[Math.floor(r() * shops.length)]
      sign(
        groupNear,
        X + sx * 14.5 - sz * 5.4,
        3.62,
        Z + sz * 14.5 + sx * 5.4,
        a,
        8.8,
        1.65,
        name,
        front ? (i === -1 ? '#ffe444' : '#3cfff1') : '#fff2b0',
        '#36234f'
      )
      if (front || (side === 0 && r() > 0.3)) {
        const off = front ? (i === -1 ? 6 : -1.6) : 9
        const ht = front && i === 0 ? 4.5 : 6.75
        const label = front ? (i === -1 ? 'HOTEL' : 'PLAY') : large[Math.floor(r() * large.length)]
        const x = X + sx * 14.6 + sz * off,
          z = Z + sz * 14.6 - sx * off
        b.box(off, 4.34 + ht * 0.5, 14.6, 0.68, ht + 0.26, 2.48, deep)
        for (const k of [-1, 1]) {
          glow.box(off, 4.34 + ht * 0.5, 14.6 + k * 1.18, 0.76, ht + 0.13, 0.1, neon)
          sign(
            groupNear,
            x + sz * k * 0.36,
            4.34 + ht * 0.5,
            z - sx * k * 0.36,
            a + (k * Math.PI) / 2,
            2.22,
            ht,
            label,
            front && i === 0 ? '#70fff9' : '#fff6ad',
            front && i === 0 ? '#49216d' : '#f32065',
            true
          )
        }
      }
    }
  }
  if (facade.xyz.length) facade.mesh(scene)
  b.mesh(groupNear)
  glow.mesh(groupNear, unlit, false)
}

function roads(city) {
  const { scene, r } = city
  const road = new Batch()
  road.box(0, -0.9, 0, EDGE * 2, 1.8, EDGE * 2, 0x454263)
  for (let a = 0; a < 2; a++) {
    road.at(0, 0, 0, a * Math.PI * 0.5)
    for (let j = -3; j <= 3; j++) {
      const x = j * GRID
      for (let i = -3; i < 3; i++) {
        const z = i * GRID + 24
        for (const k of [-1, 1]) {
          road.tile(x + k * 0.16, 0.013, z, 0.12, 30, 0xffb747)
          road.tile(x + k * 6.59, 0.014, z, 0.11, 31, 0xf5dfc6)
          road.tile(x + k * 4.68, 0.014, z, 0.065, 30, 0xd3c2bf)
          for (let u = -12; u <= 12; u += 6) road.tile(x + k * 2.54, 0.016, z + u, 0.14, 2.8, 0xffebcc)
          for (let u = -6; u <= 6; u++) road.tile(x + u, 0.014, z + k * 15.7, 0.58, 1.94, 0xf7e5df)
          road.tile(x - k * 3.26, 0.017, z + k * 13.81, 6.36, 0.32, 0xf7e5df)
          road.tile(x + k * 6.92, 0.022, z - 8, 0.48, 1.45, 0x282841)
          for (let u = 0; u < 6; u++)
            road.tile(x + k * 6.92, 0.024, z - 8.52 + u * 0.2, 0.46, 0.065, 0x666079)
          for (let u = -10; u <= 12; u += 6) road.tile(x + k * 5.62, 0.016, z + u, 1.86, 0.077, 0xe7dac8)
        }
        for (let n = 0; n < 164; n++) {
          road.tile(
            x + (r() - 0.5) * 14.34,
            0.009,
            z + (r() - 0.5) * 47,
            0.06 + r() * 0.54,
            0.05 + r() * 0.23,
            r() > 0.45 ? 0x514e6e : 0x393650
          )
        }
        for (let n = 0; n < 6; n++)
          road.tile(x + r() * 8 - 4, 0.007, z + r() * 24 - 12, 0.24 + r() * 0.69, 1 + r() * 5, 0x413e5e)
      }
    }
  }
  road.mesh(scene, undefined, false)
}

function shore(city) {
  const { scene, solids, r } = city
  const b = new Batch(),
    sea = new Batch(),
    glow = new Batch()
  sea.tile(0, -1.05, 0, 850, 850, 0x2cb9c8)
  for (let n = 0; n < 3200; n++) {
    const x = r() * 500 - 250,
      z = r() * 500 - 250
    if (Math.max(Math.abs(x), Math.abs(z)) > EDGE)
      sea.tile(x, -1.04, z, 1 + r() * 5, 0.2 + r() * 0.64, r() > 0.4 ? 0x5fd9dd : 0x2895b8)
  }
  for (let side = 0; side < 4; side++) {
    const rot = side * Math.PI * 0.5
    b.at(0, 0, 0, rot)
    b.tile(0, 0.03, 158, EDGE * 2, 14, 0xffd28e)
    b.tile(0, 0.04, 153, EDGE * 2, 4, 0xdf9b77)
    b.box(0, 0.27, 164.72, EDGE * 2, 0.54, 0.52, 0xeaa481)
    for (let k = -9; k <= 9; k++) {
      b.at(0, 0, 0, rot)
      const u = k * 17
      for (let n = 0; n < 10; n++) b.tile(u - 5 + r() * 10, 0.054, 155 + r() * 9, 0.43, 0.24, 0xe5ac73)
      const x = Math.cos(rot) * u + Math.sin(rot) * 160,
        z = -Math.sin(rot) * u + Math.cos(rot) * 160
      if (k % 3) palm(b, x, z, 6 + r() * 2, r, solids)
      else {
        b.at(x, 0, z, rot)
        b.box(0, 1.32, 0, 0.12, 2.67, 0.12, 0xf6ebbc)
        for (let n = -3; n <= 3; n++)
          b.box(
            n * 0.49,
            3 - Math.abs(n) * 0.15,
            0,
            0.5,
            0.21,
            3.4 - Math.abs(n) * 0.38,
            n % 2 ? 0xf95778 : 0xffeed7
          )
        b.box(2, 0.25, 0, 1, 0.38, 2.68, 0x7ddded)
      }
    }
    // Distant islands across the bay.
    for (let j = 0; j < 50; j++) {
      const u = r() * 500 - 250,
        h = 6 + r() * 45,
        d = 235 + r() * 46
      b.at(0, 0, 0, rot)
      b.box(u, h / 2 - 1, d, 8 + r() * 12, h, 14, 0x675c99)
      b.box(u, h, d, 6, 4, 6, 0x514979)
      glow.at(0, 0, 0, rot)
      glow.box(u, h + 2, d, 0.7, 1, 0.7, 0xff7278)
    }
  }
  b.mesh(scene)
  sea.mesh(scene, undefined, false)
  glow.mesh(scene, unlit, false)
}

export class City {
  constructor(scene, solids) {
    this.scene = scene
    this.solids = solids
    this.r = random(5076)
    this.chunks = []
    this.parks = []
    roads(this)
    for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) streetBlock(this, i, j)
    shore(this)
    this.buildings = Array.from(solids.all).filter((b) => b.kind === 'building')
  }
  update(cam, quality) {
    for (const c of this.chunks) c.group.visible = dist(c, cam.position) < (quality ? 117 : 78)
  }
}
