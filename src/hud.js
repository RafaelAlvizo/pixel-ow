import { vec, clamp, district, districts, dist, guns, plans } from './core.js'
import { icon, icons } from './icons.js'
import { MapView } from './map.js'
import { maxHP, maxShield, xpGoal, missionName, missionText } from './progress.js'
import { Menu } from './menu.js'

const el = (id) => document.getElementById(id)
const set = (id, text) => {
  const e = el(id)
  if (e.textContent !== String(text)) e.textContent = text
}
const show = (id, visible) => {
  const e = el(id)
  if (e.hidden === !!visible) e.hidden = !visible
}
const key = (k) => '<kbd>' + k + '</kbd>'
export class Hud {
  constructor(game) {
    this.g = game
    this.map = new MapView(game)
    this.menu = new Menu(game, this.map)
    document.body.classList.toggle('touch', game.touch)
    el('hud').innerHTML = `
      <div id="hurt"></div>
      <div class="stats">
        <div class="profile">
          <div class="portrait">${icon('face')}<b id="level">1</b></div>
          <div class="meters">
            <div class="vital">${icon('heart')}<div class="bar"><span id="hpbar"></span></div><b id="hp">100</b></div>
            <div class="vital">${icon('shield')}<div class="bar"><span id="shieldbar"></span></div><b id="shield">50</b></div>
            <div class="xp"><span>XP</span><div class="bar"><span id="xpbar"></span></div></div>
          </div>
        </div>
        <div class="mission"><i class="diamond"><b>!</b></i><div><strong id="title"></strong><div id="objective"></div></div></div>
      </div>
      <div class="compass"><canvas id="compass" width="860" height="100"></canvas><i></i></div>
      <div class="utility">
        <div class="wallet chip">${icon('cash')}<b id="credits"></b></div>
        <div class="chip">${icon('cube')}<b id="scrap"></b></div>
        <div class="chip clock"><span id="sun">${icon('sun')}</span><span id="moon">${icon('moon')}</span><b id="clock"></b></div>
        <button id="pause" title="Pausa y controles (Esc)" aria-label="Pausa">${icons.pause}</button>
      </div>
      <div class="radar">
        <button id="mapOpen" aria-label="Mapa (M)"><canvas id="mini" width="330" height="330"></canvas><b id="north">N</b><kbd>M</kbd></button>
        <span>${icons.pin}<strong id="district"></strong></span>
      </div>
      <div class="loadout">
        <div id="hint">${icons.mouse} Clic para jugar</div>
        <div id="buildInfo" hidden></div>
        <div class="slots" id="slots"></div>
      </div>
      <div class="ammo" id="ammo">
        <strong id="gunName"></strong>
        <div class="rounds">${icon('bulletsIcon')}<b id="mag"></b><span>/</span><span id="reserve"></span></div>
        <div class="bullets"><div id="ammobar"></div></div>
        <div class="ammoactions"><span>${key('R')} Recargar</span><button id="shopOpen">${key('TAB')} Taller</button></div>
      </div>
      <div class="speed" id="speed" hidden></div>
      <div class="stamina" id="stamina"><div></div></div>
      <div id="reticle"><i></i><i></i><i></i><i></i><b></b></div>
      <div id="hitmark" hidden>╳</div>
      <div id="objectivePoint" class="point"><i class="diamond"><b>!</b></i><span></span></div>
      <div id="waypoint" class="point" hidden><i class="diamond"><b>+</b></i><span></span></div>
      <div id="enemies"></div><div id="numbers"></div>
      <div id="interact" hidden></div><div id="pickup"></div>
      <div id="toasts"></div>
      <div id="death" hidden><h1>Sin señal</h1><strong></strong></div>
      ${
        game.touch
          ? `<div id="stick"><div></div></div>
        <div id="touchBtns">
          ${[
            ['fire', '◎'],
            ['aim', '⊕'],
            ['Space', '↑'],
            ['KeyE', 'E'],
            ['KeyF', 'F'],
            ['KeyR', 'R'],
            ['Tab', '⚙'],
          ]
            .map(([k, t]) => `<button data-mobile="${k}">${t}</button>`)
            .join('')}
        </div>`
          : ''
      }`
    this.markTime = 0
    this.nextMap = 0
    this.nextCompass = 0
    this.tips = []
    this.damageTags = []
    this.marks = []
    el('pause').onclick = () => game.open('pause')
    el('mapOpen').onclick = () => game.open('map')
    el('shopOpen').onclick = () => game.open('shop')
    this.slots()
    this.update(0)
  }
  centerStick() {
    if (el('stick')) el('stick').firstElementChild.style.transform = ''
  }
  slots() {
    const g = this.g,
      c = g.construction,
      s = g.s
    const signature = [c.on, s.level >= 2, s.kits, g.car?.id, g.touch, g.race.active].join('/')
    if (signature === this.signature) return
    this.signature = signature
    const slots = el('slots')
    if (g.car) {
      slots.innerHTML = `<button class="carhint" data-action="KeyQ">${key('Q')} ${g.race.active ? 'Cancelar carrera' : 'Contrarreloj'}</button><button class="carhint" data-action="KeyF">${key('F')} Salir</button>`
    } else {
      const items = c.on
        ? plans.map((plan, i) => [
            i + 1,
            'Digit' + (i + 1),
            plan.name,
            '<span class="planIcon plan' + i + '"></span>',
          ])
        : [
            [1, 'Digit1', 'Fusil VX-4', icon('rifle')],
            [2, 'Digit2', 'Pistola K-9', icon('pistol')],
            [3, 'Digit3', 'Escopeta M-12', icon('shotgun')],
            ['H', 'KeyH', 'Botiquín', icon('kit')],
          ]
      items.push(['B', 'KeyB', c.on ? 'Salir de construcción' : 'Construir', icon('hammer')])
      slots.innerHTML = items
        .map(
          ([k, event, title, art], i) => `
        <button aria-label="${title}" title="${title}" data-action="${event}" class="slot ${!c.on && i === 2 && s.level < 2 ? 'locked' : ''} ${i === 4 ? 'tool' : ''}">
          ${key(k)}${art}
          ${!c.on && i === 2 && s.level < 2 ? icons.lock : ''}
          ${!c.on && i === 3 ? '<small>' + s.kits + '</small>' : ''}
          ${c.on && i < 4 ? '<small>' + plans[i].cost + '</small>' : ''}
        </button>`
        )
        .join('')
    }
    for (const btn of slots.children)
      btn.onclick = () => {
        g.started = true
        g.audio.start()
        g.controls.action(btn.dataset.action)
      }
  }
  damage(pos, value, crit) {
    const div = document.createElement('b')
    div.textContent = value
    div.className = crit ? 'critical' : ''
    el('numbers').appendChild(div)
    this.damageTags.push({ pos: pos.clone().add(vec(Math.random() * 0.8 - 0.4, 0.56, 0)), div, life: 0.68 })
  }
  notify(title, body) {
    const d = document.createElement('div')
    const a = document.createElement('strong'),
      b = document.createElement('span')
    a.textContent = title
    b.textContent = body
    d.append(a, b)
    el('toasts').appendChild(d)
    this.tips.push({ d, life: 3.4 })
    if (this.tips.length > 3) this.tips.shift().d.remove()
  }
  mark(kill) {
    this.markTime = 0.165
    el('hitmark').style.color = kill ? '#ff3956' : 'white'
  }
  pickup(txt) {
    set('pickup', txt)
    this.pickupTime = 0.91
  }
  drawCompass() {
    const g = this.g,
      p = g.p,
      c = el('compass').getContext('2d')
    const deg = (p.yaw * 180) / Math.PI
    c.clearRect(0, 0, 860, 100)
    c.shadowColor = '#151028'
    c.shadowBlur = 5
    c.shadowOffsetY = 2
    c.textAlign = 'center'
    for (let j = Math.floor(deg / 5) - 13; j <= Math.ceil(deg / 5) + 13; j++) {
      const x = 430 + (j * 5 - deg) * 6.5
      c.fillStyle = '#fff'
      if (j % 9 === 0) {
        const idx = (((j % 72) + 72) % 72) / 9
        c.font = 'bold ' + (j % 18 === 0 ? '36' : '26') + 'px "Chakra Petch"'
        c.lineWidth = 4
        c.strokeStyle = '#34204677'
        const label = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][idx]
        c.strokeText(label, x, 46)
        c.fillText(label, x, 46)
      }
      c.fillRect(x - 1, 59, 3, j % 3 === 0 ? 15 : 8)
    }
    const goal = g.race.active ? g.race.target : g.target
    const offset = Math.atan2(goal.x - p.x, p.z - goal.z) - p.yaw
    const dx = 430 + ((Math.atan2(Math.sin(offset), Math.cos(offset)) * 180) / Math.PI) * 6.5
    c.fillStyle = '#ffda40'
    c.save()
    c.translate(dx, 66)
    c.rotate(0.785)
    c.fillRect(-8, -8, 16, 16)
    c.restore()
  }
  point(elm, target, h) {
    const g = this.g,
      cam = g.view.cam
    const m = vec(target.x, h, target.z).project(cam)
    const behind = m.z > 1
    let x = behind ? -m.x : m.x,
      y = -m.y
    if (behind) {
      x = x > 0 ? 1 : -1
      y = 0.08
    }
    elm.style.left = 50 + clamp(x, -0.92, 0.92) * 50 + '%'
    elm.style.top = 50 + clamp(y, -0.57, 0.58) * 50 + '%'
    elm.classList.toggle('off', behind || Math.abs(x) > 0.92)
    const txt = Math.round(dist(g.p, target)) + ' m'
    if (elm.lastElementChild.textContent !== txt) elm.lastElementChild.textContent = txt
  }
  updateTargets(dt) {
    const g = this.g,
      cam = g.view.cam
    const goal = g.race.active ? g.race.target : g.target
    const d = dist(g.p, goal)
    show('objectivePoint', d > 3.35 && !g.combat.active)
    this.point(
      el('objectivePoint'),
      goal,
      (g.race.active ? 6.1 : 3.9) + Math.min(1.29, d * 0.026) + Math.sin(g.t * 2.3) * 0.12
    )
    show('waypoint', !!g.s.waypoint)
    if (g.s.waypoint) this.point(el('waypoint'), g.s.waypoint, 3.35)
    let index = 0
    for (const e of g.combat.enemies) {
      if (!e.root.visible || (!e.mission && dist(e.pos, g.p) > 32)) continue
      const n = e.pos
        .clone()
        .add(vec(0, e.size * 0.73, 0))
        .project(cam)
      if (n.z > 1 || Math.abs(n.x) > 1 || Math.abs(n.y) > 1) continue
      if (!this.marks[index]) {
        const node = document.createElement('div')
        node.innerHTML = '<i></i>'
        el('enemies').appendChild(node)
        this.marks.push(node)
      }
      const m = this.marks[index++]
      m.hidden = false
      m.style.left = 50 + 50 * n.x + '%'
      m.style.top = 50 - 50 * n.y + '%'
      m.firstElementChild.style.width = (e.hp / e.max) * 100 + '%'
    }
    for (let i = index; i < this.marks.length; i++) this.marks[i].hidden = true
    this.damageTags = this.damageTags.filter((f) => {
      f.life -= dt
      if (f.life <= 0) {
        f.div.remove()
        return false
      }
      f.pos.y += dt * 1.2
      const n = f.pos.clone().project(cam)
      f.div.style.left = 50 + 50 * n.x + '%'
      f.div.style.top = 50 - 50 * n.y + '%'
      f.div.style.opacity = n.z < 1 ? Math.min(1, f.life * 4) : 0
      return true
    })
    this.markTime -= dt
    show('hitmark', this.markTime > 0)
    this.pickupTime = (this.pickupTime || 0) - dt
    show('pickup', this.pickupTime > 0)
    this.tips = this.tips.filter((t) => {
      t.life -= dt
      if (t.life <= 0) {
        t.d.remove()
        return false
      }
      t.d.style.opacity = Math.min(1, t.life * 3)
      return true
    })
  }
  update(dt) {
    const g = this.g,
      s = g.s,
      c = g.construction,
      p = g.p
    this.slots()
    const percentage = (id, n) => {
      el(id).style.width = 100 * clamp(n, 0, 1) + '%'
    }
    set('hp', Math.ceil(s.hp))
    set('shield', Math.ceil(s.shield))
    set('level', s.level)
    percentage('hpbar', s.hp / maxHP(s))
    percentage('shieldbar', s.shield / maxShield(s))
    percentage('xpbar', s.xp / xpGoal(s))
    set('credits', '$' + s.credits.toLocaleString('es-MX'))
    set('scrap', s.scrap)
    set('title', missionName(g))
    set('objective', missionText(g))
    const time = Math.floor(s.time * 60),
      day = s.time > 6 && s.time < 19
    set('clock', String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(time % 60).padStart(2, '0'))
    show('sun', day)
    show('moon', !day)
    set('district', districts[district(p.x, p.z)])
    this.nextMap -= dt
    this.nextCompass -= dt
    if (this.nextMap <= 0) {
      this.map.draw(el('mini'))
      el('north').style.left = 50 - 47 * Math.sin(p.yaw) + '%'
      el('north').style.top = 50 - 47 * Math.cos(p.yaw) + '%'
      this.nextMap = 0.061
    }
    if (this.nextCompass <= 0) {
      this.drawCompass()
      this.nextCompass = 0.032
    }
    this.updateTargets(dt)
    show('death', g.dead > 0)
    if (g.dead) el('death').lastElementChild.textContent = 'Reaparición en ' + Math.ceil(g.dead) + ' s'
    el('hurt').style.opacity = clamp((g.hurtTime - 4.3) * 1.5, 0, 1)
    show('hint', !g.started && !g.touch)
    show('stamina', g.stamina < 0.997 && !g.car)
    el('stamina').firstElementChild.style.width = g.stamina * 100 + '%'
    show('ammo', !g.car && !c.on)
    show('speed', !!g.car)
    show('reticle', !g.car && !c.on)
    show('buildInfo', c.on)
    if (g.car) {
      set('speed', Math.round(Math.abs(g.car.speed) * 3.6) + ' km/h')
    } else {
      ;[...el('slots').children].forEach((item, i) =>
        item.classList.toggle('active', i === (c.on ? c.idx : s.gun))
      )
      if (c.on) {
        const plan = plans[c.idx]
        set(
          'buildInfo',
          plan.name +
            '   ·   ' +
            plan.cost +
            ' piezas  —  ' +
            (c.problem || 'Colocar') +
            '   ·   R Girar   ·   ' +
            (g.touch ? '⊕' : 'Clic der.') +
            ' Retirar'
        )
      } else {
        const gun = guns[s.gun]
        set('gunName', g.reload ? 'Recargando…' : gun.name + '  /  ' + gun.type)
        set('mag', String(s.magazines[s.gun]).padStart(2, '0'))
        set('reserve', s.gun === 1 ? '∞' : s.reserves[s.gun])
        percentage('ammobar', g.reload ? 1 - g.reload / gun.reload : s.magazines[s.gun] / gun.mag)
        el('ammo').classList.toggle('empty', s.magazines[s.gun] === 0)
        el('reticle').style.setProperty('--gap', 6 - g.aim * 3 + g.hero.kick * 6 + 'px')
      }
    }
    let prompt = ''
    if (!g.car && !c.on) {
      if (dist(p, g.target) < 3.35 && !g.combat.active) prompt = key('E') + ' Activar nodo'
      else if (g.street.crates.some((c) => c.root && dist(c, p) < 2.76))
        prompt = key('E') + ' Recoger suministros'
      else if (g.street.nearest()) prompt = key('F') + ' Conducir'
    }
    if (this.prompt !== prompt) {
      el('interact').innerHTML = prompt
      this.prompt = prompt
    }
    show('interact', !!prompt)
  }
}
