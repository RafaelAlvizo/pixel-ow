import * as T from 'three'
import { Sky } from './sky.js'
import { City } from './world.js'
import { vec, clamp, Solids } from './core.js'

export class View {
  constructor(canvas, quality) {
    this.canvas = canvas
    const renderer = (this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
    }))
    renderer.shadowMap.type = T.PCFShadowMap
    this.cam = new T.PerspectiveCamera(61, 1, 0.055, 510)
    this.cam.rotation.order = 'YXZ'
    this.scene = new T.Scene()
    this.quality = quality
    this.sky = new Sky(this.scene)
    this.solids = new Solids()
    this.city = new City(this.scene, this.solids)
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }
  resize() {
    const w = window.innerWidth,
      h = window.innerHeight
    this.cam.aspect = w / h
    this.cam.updateProjectionMatrix()
    const ratio = Math.min(
      1.4,
      window.devicePixelRatio,
      (this.quality ? 975 : 580) / h,
      (this.quality ? 1800 : 1024) / w
    )
    this.renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false)
    this.renderer.shadowMap.enabled = this.quality
  }
  camera(p, pitch, aim, car, shock = 0) {
    const cam = this.cam,
      sn = Math.sin(p.yaw),
      cs = Math.cos(p.yaw)
    const narrow = clamp((1.1 - cam.aspect) * 1.6, 0, 1)
    const distance = car ? 7.45 + narrow * 1.2 : 4.3 + narrow * 1.75 - aim * (2.16 + narrow * 0.55)
    const shoulder = car ? 0 : 0.98 - aim * 0.34 - narrow * 0.12
    const target = vec(p.x, p.y + (car ? 1.73 : 1.62), p.z)
    const back = distance * Math.cos(pitch)
    const delta = vec(
      -sn * back + cs * shoulder,
      -Math.sin(pitch) * distance + (car ? 0.48 : 0.22),
      cs * back + sn * shoulder
    )
    const len = delta.length()
    delta.normalize()
    const reach = this.solids.ray(target, delta, len, car?.box).d
    cam.position.copy(target).addScaledVector(delta, reach < len ? Math.max(0.06, reach - 0.16) : len)
    cam.position.y = Math.max(0.28, cam.position.y)
    cam.rotation.set(pitch + shock * (Math.random() - 0.5), -p.yaw, shock * (Math.random() - 0.5), 'YXZ')
    cam.fov = 61 - aim * (17 - narrow * 7) + (car ? 6 : 0) + narrow * 4
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.hidden = !!car || reach < 1.34
  }
  draw(hour, t) {
    this.sky.update(hour, t, this.cam)
    this.city.update(this.cam, this.quality)
    this.renderer.render(this.scene, this.cam)
  }
}
