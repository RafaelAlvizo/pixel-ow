import { clamp } from './core.js'

export class Controls {
  constructor(game) {
    this.g = game
    this.keys = new Set()
    this.reset()
    const canvas = game.view.canvas
    this.canvas = canvas
    const begin = () => {
      game.started = true
      game.audio.start()
    }
    document.addEventListener('contextmenu', (e) => e.preventDefault())
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === canvas) this.locked = true
      else if (this.locked) {
        this.locked = false
        if (!game.page && !game.dead && !this.unlocking) game.open('pause')
        this.unlocking = false
      }
    })
    document.addEventListener('pointerlockerror', () => {
      this.fallback = true
    })
    window.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.code.startsWith('F') && e.code !== 'KeyF')) return
      if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
        e.preventDefault()
      if (e.repeat) return
      begin()
      if (game.page) {
        if (['Escape', 'KeyP', 'Tab', 'KeyM'].includes(e.code)) {
          if (e.code === 'Tab' && game.page !== 'shop') game.open('shop')
          else if (e.code === 'KeyM' && game.page !== 'map') game.open('map')
          else game.close()
        }
        return
      }
      if (game.dead) return
      this.keys.add(e.code)
      this.action(e.code)
    })
    window.addEventListener('keyup', (e) => this.keys.delete(e.code))
    window.addEventListener('blur', () => {
      this.reset()
      if (game.started && !game.page && !game.dead) game.open('pause')
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        game.save()
        if (game.started && !game.page && !game.dead) game.open('pause')
      }
    })
    canvas.addEventListener('pointerdown', (e) => {
      if (game.page || game.dead) return
      begin()
      if (e.pointerType === 'touch') {
        this.touchLook = e.pointerId
        this.lastX = e.clientX
        this.lastY = e.clientY
        canvas.setPointerCapture(e.pointerId)
        return
      }
      if (!this.locked && !this.fallback) {
        this.capture()
        return
      }
      if (!this.locked) {
        this.drag = e.pointerId
        canvas.setPointerCapture(e.pointerId)
      }
      if (e.button === 0) this.primary(true)
      if (e.button === 2) this.secondary(true)
    })
    document.addEventListener('pointerup', (e) => {
      if (e.pointerId === this.touchLook) this.touchLook = null
      if (e.pointerId === this.drag) this.drag = null
      if (e.pointerType === 'touch') return
      if (e.button === 0) this.primary(false)
      if (e.button === 2) this.secondary(false)
    })
    document.addEventListener('mousemove', (e) => {
      if (this.locked || this.drag !== null) this.look(e.movementX, e.movementY)
    })
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.touchLook) return
      this.look((e.clientX - this.lastX) * 2.1, (e.clientY - this.lastY) * 2.1)
      this.lastX = e.clientX
      this.lastY = e.clientY
    })
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (game.page || game.dead || game.car) return
        e.preventDefault()
        const dir = Math.sign(e.deltaY)
        const c = game.construction
        if (c.on) c.idx = (c.idx + dir + 4) % 4
        else {
          const count = game.s.level >= 2 ? 3 : 2
          game.equip((game.s.gun + dir + count) % count)
        }
      },
      { passive: false }
    )
    if (game.touch) this.mobile(begin)
  }
  reset() {
    this.keys.clear()
    this.aim = false
    this.fire = false
    this.drag = null
    this.stickX = 0
    this.stickZ = 0
    this.touchLook = null
    this.g.ui?.centerStick()
  }
  capture() {
    if (this.g.touch || this.locked) return
    if (!this.canvas.requestPointerLock) {
      this.fallback = true
      return
    }
    try {
      this.canvas.requestPointerLock()?.catch(() => {
        this.fallback = true
      })
    } catch {
      this.fallback = true
    }
  }
  release() {
    this.reset()
    if (document.pointerLockElement) {
      this.unlocking = true
      document.exitPointerLock()
    }
  }
  look(x, y) {
    const g = this.g
    if (g.page || g.dead || Math.abs(x) > 800 || Math.abs(y) > 800) return
    const factor = 0.00245 * g.options.sensitivity * (1 - 0.5 * g.aim)
    g.p.yaw += x * factor
    g.pitch = clamp(g.pitch - y * factor, g.car ? -0.67 : -1.06, g.car ? 0.26 : 0.87)
  }
  primary(on) {
    if (this.g.construction.on) {
      if (on) this.g.construction.place()
    } else {
      this.fire = on
      if (on) this.g.combat.shoot()
    }
  }
  secondary(on) {
    const c = this.g.construction
    if (c.on) {
      if (on) c.remove(c.aimed, true)
    } else this.aim = on
  }
  action(code) {
    const g = this.g,
      c = g.construction
    if (code === 'Escape' || code === 'KeyP') g.open('pause')
    else if (code === 'Tab') g.open('shop')
    else if (code === 'KeyM') g.open('map')
    else if (code === 'KeyF') g.street.toggle()
    else if (code === 'KeyQ') g.race.toggle()
    else if (code === 'KeyE') g.interact()
    else if (code === 'KeyH') g.heal()
    else if (code === 'Space') g.jump()
    else if (code === 'KeyR') {
      if (c.on) c.rot = (c.rot + 1) % 4
      else g.startReload()
    } else if (code === 'KeyB') {
      this.fire = false
      this.aim = false
      c.toggle()
    } else if (/^Digit[1-4]$/.test(code)) {
      const i = Number(code.at(-1)) - 1
      if (c.on) c.idx = i
      else if (i === 3) g.heal()
      else g.equip(i)
    }
  }
  mobile(begin) {
    const stick = document.querySelector('#stick')
    const move = (e) => {
      const bounds = stick.getBoundingClientRect(),
        x = ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
        y = ((e.clientY - bounds.top) / bounds.height) * 2 - 1
      const d = Math.max(1, Math.hypot(x, y))
      this.stickX = x / d
      this.stickZ = -y / d
      stick.firstElementChild.style.transform = 'translate(' + (x / d) * 74 + '%,' + (y / d) * 74 + '%)'
    }
    stick.onpointerdown = (e) => {
      begin()
      this.stick = e.pointerId
      stick.setPointerCapture(e.pointerId)
      move(e)
    }
    stick.onpointermove = (e) => {
      if (this.stick === e.pointerId) move(e)
    }
    stick.onlostpointercapture = () => {
      this.stick = null
      this.stickX = this.stickZ = 0
      this.g.ui.centerStick()
    }
    for (const btn of document.querySelectorAll('[data-mobile]')) {
      const code = btn.dataset.mobile
      btn.onpointerdown = (e) => {
        e.preventDefault()
        btn.setPointerCapture(e.pointerId)
        begin()
        if (code === 'fire') this.primary(true)
        else if (code === 'aim') this.secondary(true)
        else {
          this.keys.add(code)
          this.action(code)
        }
      }
      btn.onlostpointercapture = () => {
        if (code === 'fire') this.primary(false)
        else if (code === 'aim') this.secondary(false)
        else this.keys.delete(code)
      }
    }
  }
  held(key) {
    return this.keys.has(key) ? 1 : 0
  }
  tick(dt) {
    if (this.held('ArrowLeft') || this.held('ArrowRight') || this.held('ArrowDown') || this.held('ArrowUp'))
      this.look(
        (this.held('ArrowRight') - this.held('ArrowLeft')) * dt * 860,
        (this.held('ArrowDown') - this.held('ArrowUp')) * dt * 670
      )
    return {
      x: this.held('KeyD') - this.held('KeyA') + this.stickX,
      z: this.held('KeyW') - this.held('KeyS') + this.stickZ,
      sprint:
        this.held('ShiftLeft') || this.held('ShiftRight') || Math.hypot(this.stickX, this.stickZ) > 0.91,
      brake: this.held('Space'),
    }
  }
}
