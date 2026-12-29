// The small step sequencer runs on the Web Audio clock and adds drums in combat.
export class AudioEngine {
  constructor(options) {
    this.opts = options
    this.step = 0
    this.next = 0
    this.engine = null
  }
  start() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const c = (this.ctx = new AudioContext())
      this.master = c.createGain()
      this.master.gain.value = 0.43
      this.master.connect(c.destination)
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
      const samples = this.noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
  }
  tone(f, end, len, vol, type = 'sine', delay = 0, music = false) {
    if (!this.ctx || (!music && !this.opts.sound)) return
    const c = this.ctx,
      t = c.currentTime + delay,
      g = c.createGain()
    let src
    if (type === 'noise') {
      src = c.createBufferSource()
      src.buffer = this.noise
      const filter = c.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(f, t)
      filter.frequency.exponentialRampToValueAtTime(end, t + len)
      src.connect(filter)
      filter.connect(g)
    } else {
      src = c.createOscillator()
      src.type = type
      src.frequency.setValueAtTime(f, t)
      src.frequency.exponentialRampToValueAtTime(end, t + len)
      src.connect(g)
    }
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vol, t + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    g.connect(this.master)
    src.start(t)
    src.stop(t + len + 0.02)
  }
  fx(name, idx = 0) {
    const n = this.tone.bind(this)
    switch (name) {
      case 'fire':
        n(183, 39, 0.21, 0.77, 'triangle')
        n(6700, 240, idx === 2 ? 0.52 : 0.26, idx === 2 ? 0.95 : 0.51, 'noise')
        n(1040, 76, 0.094, 0.12, 'square')
        break
      case 'bolt':
        n(723, 86, 0.28, 0.12, 'sawtooth')
        break
      case 'hit':
        n(1440, 940, 0.11, 0.19, 'triangle')
        n(530, 160, 0.16, 0.27, 'noise')
        break
      case 'hurt':
        n(160, 60, 0.37, 0.36, 'sawtooth')
        n(1400, 130, 0.32, 0.37, 'noise')
        break
      case 'boom':
        n(98, 27, 0.76, 0.76)
        n(3600, 51, 0.79, 0.69, 'noise')
        break
      case 'walk':
        n(620, 93, 0.14, 0.12, 'noise')
        break
      case 'jump':
        n(135, 499, 0.21, 0.14, 'triangle')
        break
      case 'build':
        n(100, 40, 0.31, 0.56)
        n(3300, 225, 0.31, 0.51, 'noise')
        n(720, 990, 0.13, 0.12, 'triangle', 0.08)
        break
      case 'reload':
        n(2800, 420, 0.14, 0.34, 'noise')
        n(3100, 1200, 0.18, 0.31, 'noise', 0.28)
        break
      case 'fail':
        n(185, 105, 0.12, 0.18, 'square')
        break
      case 'loot':
        n(680, 900, 0.12, 0.21, 'sine')
        n(1200, 1400, 0.28, 0.16, 'triangle', 0.067)
        break
      case 'level':
        ;[392, 493.88, 587.33, 783.99, 988].forEach((f, i) => n(f, f, 0.56, 0.25, 'triangle', i * 0.08))
        break
      default:
        n(511, 850, 0.108, 0.13, 'triangle')
    }
  }
  tick(combat, speed, paused = false) {
    const c = this.ctx
    if (!c) return
    if (speed !== null && this.opts.sound && !paused) {
      if (!this.engine) {
        const osc = c.createOscillator(),
          gain = c.createGain()
        osc.type = 'sawtooth'
        gain.gain.value = 0.048
        osc.connect(gain)
        gain.connect(this.master)
        osc.start()
        this.engine = osc
      }
      this.engine.frequency.setTargetAtTime(43 + Math.abs(speed) * 2.7, c.currentTime, 0.055)
    } else if (this.engine) {
      this.engine.stop()
      this.engine = null
    }
    if (paused || !this.opts.music) return
    this.next = Math.max(this.next, c.currentTime)
    while (this.next < c.currentTime + 0.13) {
      const i = this.step++ % 64,
        dt = this.next - c.currentTime
      const bass = [55, 43.654, 65.406, 48.999][i >> 4]
      const note = bass * Math.pow(2, [0, 7, 12, 19, 12, 7, 12, 15][(i >> 1) % 8] / 12)
      this.tone(bass * (i % 2 ? 2 : 1), bass, 0.26, 0.141, 'triangle', dt, true)
      if (i % 2 === 0) this.tone(note * 4, note * 4, 0.48, 0.045, 'sine', dt, true)
      if (!(i % 4)) this.tone(122, 38, 0.28, 0.24, 'sine', dt, true)
      if (i % 8 === 4) this.tone(2200, 330, 0.21, 0.072, 'noise', dt, true)
      if (combat || i % 4 === 2) this.tone(8900, 4100, 0.058, 0.028, 'noise', dt, true)
      this.next += 0.148
    }
  }
}
