import * as T from 'three'
import { Batch, group, unlit, random, TAU, ease, clamp } from './core.js'

const ink = 0x181831,
  navy = 0x282845,
  denim = 0x343653,
  sole = 0xffead7
const amber = 0xffae17,
  gold = 0xffd438,
  orange = 0xeb671b,
  skin = 0xd67d52,
  hair = 0x201a30

export function weapon(parent, idx) {
  const b = new Batch(),
    long = idx !== 1,
    accent = [amber, 0x49e4ff, 0xef5158][idx]
  b.box(0, 0, 0, 0.155, 0.17, long ? 0.55 : 0.34, ink)
  b.box(0, 0.068, -0.035, 0.164, 0.085, long ? 0.51 : 0.34, 0x484966)
  b.box(0, -0.13, 0.1, 0.09, 0.22, 0.11, navy, 0, 1, -0.17)
  b.box(0.082, 0.029, 0.06, 0.016, 0.052, 0.15, accent)
  if (long) {
    b.box(0, 0, 0.42, 0.12, 0.11, 0.36, 0x434259)
    b.box(0, -0.033, 0.6, 0.17, 0.215, 0.18, ink)
    b.box(0, -0.16, -0.14, 0.128, 0.29, 0.17, navy, 0, 1, 0.19)
    b.box(0, 0.012, -0.42, 0.149, 0.153, 0.35, idx === 0 ? navy : accent)
    for (let n = 0; n < 4; n++) b.box(0, 0.019, -0.29 - n * 0.065, 0.156, 0.16, 0.033, 0x48455a)
    b.box(0, 0.18, -0.025, 0.098, 0.119, 0.138, ink)
    b.box(0, 0.19, 0.046, 0.071, 0.059, 0.009, 0x3edbff)
    b.box(0, 0.13, -0.52, 0.065, 0.1, 0.055, ink)
  }
  const len = long ? 0.7 : 0.225
  b.box(0, 0, -len, 0.098, 0.098, long ? 0.32 : 0.15, 0x494959)
  b.box(0, 0, -len - 0.13, 0.122, 0.119, 0.159, ink)
  b.box(0, 0, -len - 0.17, 0.125, 0.125, 0.035, accent)
  return b.mesh(parent)
}

export class Hero {
  constructor(scene) {
    this.root = group(scene)
    this.upper = group(this.root, 0, 0.79, 0)
    this.head = group(this.upper, 0, 0.7, 0)
    const b = new Batch()
    b.box(0, 0.052, 0, 0.62, 0.23, 0.4, ink)
    b.box(0, 0.12, 0, 0.69, 0.16, 0.442, orange)
    b.box(0, 0.407, 0, 0.68, 0.52, 0.44, amber)
    b.box(0, 0.54, 0, 0.725, 0.24, 0.46, gold)
    b.box(0, 0.184, 0, 0.73, 0.114, 0.48, ink)
    b.box(0, 0.224, 0, 0.74, 0.035, 0.49, 0x454359)
    b.box(0, 0.47, -0.215, 0.23, 0.48, 0.09, navy)
    b.box(0, 0.67, 0, 0.43, 0.19, 0.34, skin)
    b.box(0, 0.624, 0.214, 0.64, 0.14, 0.19, orange)
    b.box(0, 0.627, 0.253, 0.57, 0.112, 0.16, gold)
    b.box(0, 0.525, 0.27, 0.41, 0.12, 0.107, 0xffc020)
    for (const k of [-1, 1]) {
      b.box(k * 0.304, 0.429, 0, 0.091, 0.44, 0.475, orange)
      b.box(k * 0.282, 0.39, 0.24, 0.063, 0.34, 0.052, 0xffc928)
      b.box(k * 0.31, 0.63, -0.173, 0.107, 0.13, 0.21, ink)
      b.box(k * 0.319, 0.123, 0.169, 0.136, 0.17, 0.179, 0x414160)
      b.box(k * 0.319, 0.14, 0.265, 0.116, 0.045, 0.023, ink)
    }
    // Stitched lightning emblem on the jacket.
    const patch = [
      '00001111',
      '00011110',
      '00111100',
      '01111111',
      '11111110',
      '00011100',
      '00111000',
      '00110000',
      '01100000',
    ]
    patch.forEach((row, y) =>
      [...row].forEach((v, x) => {
        if (v === '1') b.box((x - 3.5) * 0.044, 0.478 - y * 0.031, 0.255, 0.045, 0.032, 0.052, ink)
      })
    )
    const jacket = b.mesh(this.upper)
    jacket.material = jacket.material.clone()
    jacket.material.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight+=diffuseColor.rgb*vec3(.41,.45,.29);\n#include <opaque_fragment>'
      )
    }
    const head = new Batch(),
      r = random(174)
    head.box(0, 0.255, -0.015, 0.537, 0.51, 0.501, skin)
    head.box(0, 0.26, -0.25, 0.49, 0.38, 0.1, 0xffae71)
    head.box(0, 0.236, -0.296, 0.58, 0.13, 0.067, ink)
    head.box(0, 0.239, -0.335, 0.44, 0.076, 0.03, 0x50f7fa)
    head.box(0, 0.4, 0.01, 0.6, 0.35, 0.57, hair)
    head.box(0, 0.17, 0.205, 0.516, 0.17, 0.149, hair)
    head.box(0, 0.49, -0.029, 0.63, 0.16, 0.63, 0x292038)
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 5; j++) {
        const h = 0.055 * Math.floor(r() * 4) + 0.055 + (j === 0 ? 0.069 : 0)
        head.box(
          (i - 3) * 0.091,
          0.54 + h / 2,
          (j - 2.3) * 0.126,
          0.1,
          h,
          0.14,
          [0x271f35, 0x31243b, 0x211d35, 0x38283d][Math.floor(r() * 4)]
        )
      }
      head.box(
        (i - 3) * 0.082,
        0.232 + r() * 0.079,
        0.288,
        0.09,
        0.186 + r() * 0.11,
        0.065,
        r() < 0.7 ? hair : 0x30223b
      )
    }
    for (const k of [-1, 1]) {
      head.box(k * 0.289, 0.168, 0.012, 0.084, 0.147, 0.141, 0xf09a66)
      head.box(k * 0.293, 0.342, -0.066, 0.068, 0.17, 0.32, hair)
      head.box(k * 0.302, 0.24, -0.023, 0.038, 0.112, 0.51, ink)
      head.box(k * 0.329, 0.203, 0.022, 0.058, 0.217, 0.186, navy)
      head.box(k * 0.362, 0.203, 0.022, 0.02, 0.137, 0.12, amber)
      head.box(k * 0.374, 0.203, 0.022, 0.016, 0.054, 0.087, ink)
    }
    head.box(0, 0.105, 0.267, 0.355, 0.03, 0.04, 0x4a3046)
    head.box(-0.213, 0.367, 0.306, 0.134, 0.039, 0.022, 0x483050)
    head.box(0.106, 0.493, 0.295, 0.157, 0.047, 0.031, 0x42304b)
    head.mesh(this.head)
    this.legs = []
    this.arms = []
    for (const k of [-1, 1]) {
      const leg = group(this.root, k * 0.193, 0.831, k * 0.097),
        l = new Batch()
      leg.rotation.y = -k * 0.126
      l.box(0, -0.246, 0, 0.287, 0.49, 0.337, navy)
      l.box(0, -0.5, 0, 0.257, 0.292, 0.28, 0x24273f)
      l.box(k * 0.132, -0.26, 0.02, 0.078, 0.202, 0.225, denim)
      l.box(k * 0.158, -0.217, 0.02, 0.04, 0.069, 0.239, 0x4a4965)
      l.box(0, -0.425, 0, 0.264, 0.12, 0.31, ink)
      l.box(0.012, -0.433, -0.143, 0.23, 0.183, 0.09, denim)
      l.box(0, -0.62, 0.002, 0.265, 0.09, 0.289, ink)
      l.box(0, -0.719, -0.044, 0.28, 0.158, 0.415, ink)
      l.box(0, -0.787, -0.044, 0.295, 0.081, 0.44, sole)
      l.box(0, -0.687, 0.149, 0.285, 0.09, 0.053, amber)
      l.box(k * 0.139, -0.7, -0.035, 0.039, 0.048, 0.246, orange)
      l.mesh(leg)
      this.legs.push(leg)
      const arm = group(this.upper, k * 0.462, 0.557, 0),
        a = new Batch()
      a.box(0, -0.104, 0, 0.243, 0.36, 0.357, amber)
      a.box(0, 0.05, 0, 0.255, 0.134, 0.364, gold)
      a.box(0, -0.154, 0, 0.251, 0.081, 0.368, ink)
      a.box(0, -0.285, 0, 0.25, 0.122, 0.316, orange)
      a.box(0, -0.37, 0, 0.223, 0.105, 0.274, ink)
      a.box(0, -0.392, -0.146, 0.208, 0.188, 0.393, skin)
      a.box(0, -0.364, -0.296, 0.221, 0.208, 0.176, navy)
      a.box(0, -0.306, -0.443, 0.223, 0.205, 0.186, ink)
      a.box(0, -0.254, -0.46, 0.234, 0.093, 0.156, 0x3e4152)
      a.mesh(arm)
      this.arms.push(arm)
    }
    this.gun = group(this.upper, 0.49, 0.46, -0.57)
    this.weapons = [0, 1, 2].map((j) => weapon(this.gun, j))
    this.tip = group(this.gun, 0, 0, -0.96)
    this.flash = new Batch()
      .box(0, 0, 0, 0.12, 0.34, 0.14, 0xff9b13)
      .box(0, 0, 0, 0.35, 0.14, 0.15, 0xffdf79)
      .box(0, 0, -0.04, 0.14, 0.14, 0.51, 0xffffb5)
      .mesh(this.tip, unlit, false)
    this.flash.visible = false
    this.cycle = 0
    this.run = 0
    this.kick = 0
  }
  pose(p, dt, t, aim, gun, reloading, pitch) {
    this.run = ease(this.run, clamp(Math.hypot(p.vx, p.vz) / 7, 0, 1), 15, dt)
    this.kick = ease(this.kick, 0, 19, dt)
    this.cycle += dt * (5 + this.run * 8)
    const swing = Math.sin(this.cycle) * this.run
    this.root.position.set(p.x, p.y, p.z)
    this.root.rotation.y = -p.yaw
    this.upper.position.y = 0.79 + Math.sin(t * 2.3) * 0.009 + Math.abs(swing) * 0.064
    this.upper.rotation.x = pitch * 0.33 - this.run * 0.11
    this.upper.rotation.y = -0.24 * (1 - aim) + swing * 0.055
    this.head.rotation.y = 0.19 * (1 - aim)
    this.head.rotation.x = pitch * 0.55
    this.legs[0].rotation.x = p.ground ? swing * 0.98 : -0.48
    this.legs[1].rotation.x = p.ground ? -swing * 0.98 : 0.66
    this.arms[0].rotation.y = 1
    this.arms[0].rotation.x = 0.5 + pitch * 0.38 + (reloading ? -0.45 : 0.21)
    this.arms[1].rotation.x = 0.45 + pitch * 0.55 + aim * 0.34 + this.kick * 0.24
    this.gun.rotation.x = pitch * 0.6 + (reloading ? 0.8 : this.kick * 0.18) - 0.09 * (1 - aim)
    this.gun.rotation.y = -0.53 * (1 - aim)
    this.gun.position.set(0.5 - aim * 0.11, 0.445 + aim * 0.166, -0.53 + this.kick * 0.11)
    this.tip.position.z = gun === 1 ? -0.45 : -0.92
    this.flash.visible = this.kick > 0.55
    this.weapons.forEach((m, i) => (m.visible = i === gun))
  }
}

export function carModel(scene, color, id) {
  const root = group(scene),
    b = new Batch(),
    l = new Batch()
  const trim = 0x1d2139,
    glass = 0x343558,
    steel = 0xa5aec6
  b.box(0, 0.4, 0, 2.12, 0.36, 4.31, trim)
  b.box(0, 0.681, 0, 2.14, 0.464, 4.37, color)
  b.box(0, 0.88, -1.48, 2.06, 0.17, 1.23, color)
  b.box(0, 1.106, 0.144, 1.84, 0.53, 2.48, glass)
  b.box(0, 1.187, 0.172, 1.81, 0.414, 2.06, 0x252945)
  b.box(0, 1.403, 0.224, 1.92, 0.125, 2.1, color)
  b.box(0, 1.19, -0.944, 1.81, 0.545, 0.082, 0x504366, 0, 1, 0.46)
  b.box(0, 1.167, 1.32, 1.778, 0.563, 0.092, glass, 0, 1, -0.51)
  for (const k of [-1, 1]) {
    b.box(k * 0.94, 1.181, 0.26, 0.077, 0.44, 0.136, trim)
    b.box(k * 0.93, 1.154, -0.892, 0.108, 0.563, 0.09, color, 0, 1, 0.48)
    b.box(k * 0.93, 1.154, 1.292, 0.148, 0.607, 0.178, color, 0, 1, -0.54)
    b.box(k * 1.09, 1.06, -0.72, 0.266, 0.156, 0.19, color)
    b.box(k * 1.072, 0.818, -0.07, 0.041, 0.047, 4.21, trim)
    b.box(k * 1.078, 0.712, 0.028, 0.032, 0.062, 0.247, steel)
    for (const n of [-1, 1]) {
      b.box(k * 0.93, 0.396, n * 1.392, 0.414, 0.63, 0.797, 0x151329)
      b.box(k * 0.93, 0.396, n * 1.392, 0.414, 0.792, 0.604, 0x151329)
      b.box(k * 1.141, 0.396, n * 1.392, 0.038, 0.438, 0.438, steel)
      b.box(k * 1.165, 0.396, n * 1.392, 0.031, 0.246, 0.246, navy)
    }
    l.box(k * 0.746, 0.718, -2.196, 0.475, 0.186, 0.043, 0xfff6c8)
    l.box(k * 0.641, 0.712, 2.195, 0.763, 0.159, 0.058, 0xff1d44)
    b.box(k * 0.623, 0.28, 2.165, 0.249, 0.134, 0.126, steel)
    if (id % 3 === 0) b.box(k * 0.7, 1.027, 1.961, 0.083, 0.32, 0.135, trim)
  }
  if (id % 3 === 0) b.box(0, 1.208, 1.98, 2.178, 0.107, 0.326, trim)
  if (id % 5 === 1) {
    b.box(0, 1.604, 0.18, 0.94, 0.233, 0.405, ink)
    l.box(0, 1.627, 0.18, 0.813, 0.15, 0.437, 0xffc02e)
  }
  b.box(0, 0.568, -2.202, 0.933, 0.264, 0.081, ink)
  b.box(0, 0.486, 2.194, 0.517, 0.188, 0.048, 0xffe5a7)
  b.mesh(root)
  l.mesh(root, unlit, false)
  return root
}

export function pedestrian(scene, id) {
  const g = group(scene),
    body = new Batch(),
    legs = []
  const col = [0xff4a85, 0x28c3d0, 0xfc9954, 0x8799ff, 0x35d797, 0xffe36b][id % 6]
  const face = [0xe58760, 0xffbb7f, 0x99543a][id % 3]
  body.box(0, 1, 0, 0.52, 0.638, 0.32, col)
  body.box(0, 1.55, 0, 0.4, 0.424, 0.386, face)
  body.box(0, 1.746, 0, 0.44, 0.186, 0.43, id % 3 ? ink : 0x873449)
  body.box(0, 1.586, -0.193, 0.411, 0.073, 0.055, ink)
  if (id % 2) body.box(0, 1.76, -0.229, 0.438, 0.053, 0.27, col)
  for (const k of [-1, 1]) {
    body.box(k * 0.338, 1.164, 0, 0.151, 0.287, 0.275, col)
    body.box(k * 0.338, 0.88, 0, 0.141, 0.3, 0.2, face)
    const l = group(g, k * 0.138, 0.706, 0)
    new Batch()
      .box(0, -0.298, 0, 0.221, 0.6, 0.268, navy)
      .box(0, -0.628, -0.046, 0.239, 0.156, 0.335, sole)
      .mesh(l)
    legs.push(l)
  }
  body.mesh(g)
  return { g, legs }
}

export function droneModel(scene, boss) {
  const root = group(scene),
    b = new Batch(),
    eye = new Batch()
  b.box(0, 0, 0, 0.938, 0.602, 0.751, 0x352b48)
  b.box(0, 0.274, 0, 1.02, 0.187, 0.818, boss ? 0xffab24 : 0xeb345e)
  b.box(0, -0.27, 0, 0.693, 0.2, 0.672, ink)
  b.box(0, 0, -0.401, 0.751, 0.341, 0.18, ink)
  eye.box(0, 0, -0.506, 0.63, 0.142, 0.041, 0xff234a)
  eye.box(0, 0, -0.543, 0.212, 0.228, 0.048, 0xfff6b0)
  for (const k of [-1, 1]) {
    b.box(k * 0.63, 0.042, 0, 0.36, 0.228, 0.32, ink)
    b.box(k * 0.832, 0.016, 0, 0.31, 0.528, 0.81, 0x655675)
    b.box(k * 0.851, 0.256, 0, 0.423, 0.133, 0.91, 0xe92452)
    eye.box(k * 0.848, -0.283, 0, 0.247, 0.128, 0.412, 0xff345a)
    b.box(k * 0.31, -0.27, -0.422, 0.16, 0.18, 0.362, navy)
  }
  const hull = b.mesh(root)
  eye.mesh(root, unlit, false)
  hull.material = hull.material.clone()
  if (boss) root.scale.setScalar(2)
  return { root, hull }
}

export function crateModel(scene) {
  const b = new Batch()
  b.box(0, 0.51, 0, 1.25, 0.936, 1.17, 0x336a87)
  b.box(0, 0.556, 0, 1.3, 0.64, 1.23, 0x243959)
  for (const k of [-1, 1]) {
    b.box(0, 0.56, k * 0.617, 1.23, 0.19, 0.041, 0xffab30)
    b.box(k * 0.46, 0.58, 0, 0.141, 0.97, 1.32, 0x538da4)
    b.box(k * 0.46, 1, 0, 0.166, 0.11, 1.36, 0xffca4d)
  }
  b.box(0, 0.52, 0, 0.227, 0.319, 1.337, 0x67ffe6)
  b.box(0, 0.99, 0, 1.26, 0.119, 1.25, 0x488094)
  return b.mesh(scene)
}
export function relayModel(scene, x, z) {
  const g = group(scene, x, 0.11, z)
  const b = new Batch()
  b.box(0, 0.149, 0, 1.59, 0.298, 1.52, ink)
  b.box(0, 1, 0, 0.92, 1.75, 0.82, navy)
  b.box(0, 1.48, 0, 1.159, 1.09, 0.853, 0x454b6a)
  b.box(0, 2.148, 0, 1.26, 0.2, 0.93, ink)
  b.box(0, 2.647, 0, 0.131, 1, 0.142, ink)
  for (let k of [-1, 1]) b.box(k * 0.563, 1.28, 0, 0.142, 1.533, 0.934, amber)
  b.mesh(g)
  const mat = new T.MeshBasicMaterial({ color: 0xffcc33 })
  const screen = new Batch()
    .box(0, 1.504, 0, 0.863, 0.564, 0.937, 0xffffff)
    .box(0, 3.167, 0, 0.218, 0.286, 0.218, 0xffffff)
    .box(0, 0.791, 0, 1.031, 0.116, 0.967, 0xffffff)
    .mesh(g, mat, false)
  const ring = new Batch()
  for (let i = 0; i < 32; i++) ring.at(0, 0, 0, (i * TAU) / 32).tile(0, 0.032, 2.43, 0.356, 0.097, 0xffffff)
  ring.mesh(g, mat, false)
  return { g, screen }
}

export function buildingMesh(idx, ghostMaterial = null) {
  const root = group(),
    b = new Batch(),
    lights = new Batch()
  const metal = 0x394467,
    panel = 0x57728e
  if (idx === 0) {
    b.box(0, 1.125, 0, 3.4, 2.25, 0.35, metal)
    for (let j = 0; j < 3; j++) b.box(0, 0.37 + 0.731 * j, 0, 3.22, 0.64, 0.41, panel)
    for (const k of [-1, 1]) {
      b.box(k * 1.49, 1.125, 0, 0.216, 2.25, 0.432, ink)
      b.box(k * 1.49, 1.822, 0, 0.221, 0.49, 0.44, amber)
    }
    lights.box(0, 2.083, 0, 2.55, 0.064, 0.421, 0x4fffe6)
  } else if (idx === 1) {
    for (let j = 0; j < 6; j++) {
      b.box(0, j * 0.375 + 0.17, 1.4167 - j * 0.5667, 3.4, 0.34, 0.593, panel)
      b.box(0, j * 0.375 + 0.35, 1.4167 - j * 0.5667, 3.4, 0.05, 0.58, amber)
      for (let k of [-1, 1])
        b.box(k * 1.55, j * 0.1875 + 0.165, 1.4167 - j * 0.5667, 0.22, j * 0.375 + 0.33, 0.575, metal)
    }
  } else if (idx === 2) {
    b.box(0, 0.21, 0, 1.45, 0.42, 1.45, metal)
    b.box(0, 0.8, 0, 0.64, 0.881, 0.64, ink)
    b.box(0, 0.821, 0, 0.721, 0.352, 0.722, amber)
    b.box(0, 1.397, 0, 1.01, 0.598, 0.93, panel)
    for (const k of [-1, 1]) b.box(k * 0.35, 1.408, -0.646, 0.163, 0.169, 0.823, ink)
    lights.box(0, 1.467, -0.489, 0.368, 0.131, 0.059, 0x4fffe3)
  } else {
    b.box(0, 0.09, 0, 2.4, 0.18, 2.4, metal)
    lights.box(0, 0.185, 0, 0.412, 0.02, 1.56, 0x65ff92)
    lights.box(0, 0.185, 0, 1.56, 0.02, 0.412, 0x65ff92)
  }
  b.mesh(root, ghostMaterial || undefined, !ghostMaterial)
  if (lights.i.length) lights.mesh(root, ghostMaterial || unlit, false)
  return root
}
