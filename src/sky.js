import * as T from 'three'
import { canvas, random, TAU, clamp, vec } from './core.js'

// A low-resolution cloud panorama scrolls across a continuous sky gradient.
// The four bands of the cloud texture encode sunlit edges and shadow.
function cloudAtlas() {
  const r = random(9211),
    c = canvas(2048, 384)
  function cloud(x, y, w, h) {
    const parts = []
    for (let j = 0; j < 14; j++) {
      const p = r() * 0.94 + 0.03,
        rad = (0.22 + r() * 0.48) * Math.sin(p * Math.PI)
      parts.push([x + w * p, y - h * rad * 0.45, w * (0.08 + r() * 0.13), h * rad])
    }
    for (const [dy, dx, col] of [
      [3, 0, '#fff'],
      [0, 0, '#bbb'],
      [-4, 2, '#888'],
      [-9, 4, '#555'],
    ]) {
      c.fillStyle = col
      for (const [px, py, rx, ry] of parts) {
        c.beginPath()
        c.ellipse(px + dx, py + dy, rx, Math.max(0.01, ry), 0, 0, TAU)
        c.fill()
      }
      c.fillRect(x, y + dy - 3, w, 4)
    }
    for (let j = 0; j < 14; j++) {
      c.fillStyle = r() < 0.6 ? '#fff' : '#ccc'
      c.fillRect(x + r() * w * 1.6 - w * 0.25, y + 3 + r() * 9, r() * w * 0.28, 1 + r() * 2)
    }
  }
  for (let j = 0; j < 88; j++) {
    const x = r() * 2048,
      y = 154 + r() * 165
    if (x > 805 && x < 1160 && y > 187) continue
    cloud(x, y, 20 + r() * 142, 3 + r() * 29)
  }
  cloud(786, 225, 174, 31)
  cloud(1081, 207, 182, 46)
  cloud(869, 267, 93, 13)
  cloud(1055, 259, 102, 16)
  cloud(955, 177, 59, 7)
  const t = new T.CanvasTexture(c.canvas)
  t.magFilter = t.minFilter = T.NearestFilter
  t.wrapS = T.RepeatWrapping
  return t
}

const skyFragment = `
varying vec3 vDir;
uniform float hour,seconds,day,dusk;
uniform sampler2D clouds;
float hash(vec2 p){return fract(sin(dot(p,vec2(43.21,72.54)))*345.761);}
void main(){
  vec3 dir=normalize(vDir);
  float az=atan(dir.x,-dir.z);
  vec2 uv=floor(vec2(az,asin(dir.y))*360.)/360.;
  float h=uv.y;
  float height=max(h,0.);
  vec3 low=mix(vec3(.84,.87,.97),vec3(1.,.59,.47),dusk);
  vec3 mid=mix(vec3(.30,.73,1.),vec3(.99,.39,.55),dusk);
  vec3 high=mix(vec3(.075,.40,.85),vec3(.32,.26,.69),dusk);
  vec3 c=mix(low,mid,smoothstep(0.,.26,height));
  c=mix(c,high,smoothstep(.12,.59,height));
  c=mix(c,high*.54,smoothstep(.58,1.42,height));
  vec3 night=mix(vec3(.21,.16,.4),vec3(.02,.035,.135),smoothstep(0.,.62,height));
  c=mix(night,c,day);
  float phase=(hour-18.)*.261799;
  vec2 offset=vec2(uv.x+.004,uv.y+sin(phase)*.86-.065);
  float d=length(offset);
  if(hour<12.) d=length(vec2(abs(uv.x)-3.06,uv.y-cos((hour-12.)*.261799)*.86-.065));
  float glow=exp(-d*4.);
  c+=day*vec3(.6,.48,.16)*glow;
  c=mix(c,vec3(1.,.81,.43),day*min(1.,pow(glow,2.)*1.3));
  if(d<.102 && (offset.y>-.009 || mod(offset.y,.018) > -offset.y*.074)){
    c=mix(c,mix(vec3(1.,.81,.32),vec3(1.,1.,.84),smoothstep(-.09,.05,offset.y)),day);
  }
  if(hash(uv)>.998 && h>.08) c+=vec3((1.-day)*.88);
  if(distance(uv,vec2(-.48,.56))<.058)c+=vec3(.75,.86,1.)*(1.-day);
  vec4 cl=texture2D(clouds, vec2(.5+uv.x/6.28318+seconds*.00135,.17+h*.91));
  vec3 cloud=mix(vec3(.74,.78,.96),vec3(.88,.37,.58),dusk);
  cloud=mix(cloud,mix(vec3(1.),vec3(1.,.79,.59),dusk),cl.r);
  cloud+=vec3(.15,.09,.025)*glow;
  cloud=mix(vec3(.17,.15,.32)*cl.r,cloud,day);
  c=mix(c,cloud,cl.a*smoothstep(-.08,.23,h)*.94);
  if(h<.13) {
    float x=floor(uv.x*156.)/156.;
    float ridge=.044+.025*sin(x*22.)+.015*sin(x*56.)+.009*hash(vec2(x,0.));
    if(h<ridge) c=mix(c,mix(vec3(.14,.12,.29),vec3(.67,.47,.65),day),.54);
  }
  gl_FragColor=vec4(c,1.);
}`
export class Sky {
  constructor(scene) {
    const mat = new T.ShaderMaterial({
      uniforms: {
        clouds: { value: cloudAtlas() },
        hour: { value: 17.35 },
        seconds: { value: 0 },
        day: { value: 1 },
        dusk: { value: 1 },
      },
      vertexShader: `varying vec3 vDir;
      void main(){vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: skyFragment,
      side: T.BackSide,
      depthWrite: false,
    })
    this.dome = new T.Mesh(new T.SphereGeometry(410, 40, 24), mat)
    this.dome.renderOrder = -100
    this.dome.frustumCulled = false
    this.hemi = new T.HemisphereLight(0xfff7ff, 0xd0bbfc, 2.1)
    const sun = (this.sun = new T.DirectionalLight(0xffdda3, 2.25))
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -37, right: 37, bottom: -37, top: 37, near: 0.2, far: 165 })
    sun.shadow.normalBias = 0.035
    sun.shadow.bias = -0.00024
    scene.add(sun, sun.target, this.dome, this.hemi)
    this.fog = scene.fog = new T.FogExp2(0xffac98, 0.01)
    this.offset = vec(-51, 66, -42)
    this.u = mat.uniforms
  }
  update(hour, t, cam) {
    this.dome.position.copy(cam.position)
    const day = clamp((Math.cos(((hour - 12) * TAU) / 24) + 0.26) * 3, 0, 1)
    const dusk = clamp(1 - Math.abs(Math.abs(hour - 12) - 5.7) / 2.7, 0, 1)
    this.u.day.value = day
    this.u.dusk.value = dusk
    this.u.hour.value = hour
    this.u.seconds.value = t
    this.fog.color
      .set(0xb4dfff)
      .lerp(new T.Color(0xffad9c), dusk)
      .lerp(new T.Color(0x342758), 1 - day)
    this.hemi.color.set(0xfff4ff).lerp(new T.Color(0x998cff), 1 - day)
    this.hemi.intensity = 1.6 + day * 0.91
    this.sun.color
      .set(0xfff6dc)
      .lerp(new T.Color(0xffce92), dusk)
      .lerp(new T.Color(0x96c5ff), 1 - day)
    this.sun.intensity = 1.06 + day * 1.4
    this.sun.target.position.set(Math.round(cam.position.x / 4) * 4, 0, Math.round(cam.position.z / 4) * 4)
    this.sun.position.copy(this.sun.target.position).add(this.offset)
  }
}
