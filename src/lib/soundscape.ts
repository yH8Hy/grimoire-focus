import type { ChannelId } from '../types'

// ─── Noise buffer generation ──────────────────────────────────────────────────

function makeWhiteNoise(ctx: AudioContext, duration: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * duration)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
  return buf
}

/** Paul Kellet's pink noise approximation via IIR on white noise. */
function makePinkNoise(ctx: AudioContext, duration: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * duration)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1
    b0 = 0.99886 * b0 + w * 0.0555179
    b1 = 0.99332 * b1 + w * 0.0750759
    b2 = 0.96900 * b2 + w * 0.1538520
    b3 = 0.86650 * b3 + w * 0.3104856
    b4 = 0.55000 * b4 + w * 0.5329522
    b5 = -0.7616 * b5 - w * 0.0168980
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
    b6 = w * 0.115926
  }
  return buf
}

function makeLoopingSource(
  ctx: AudioContext,
  buffer: AudioBuffer,
): AudioBufferSourceNode {
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  return src
}

// ─── AudioEngine ─────────────────────────────────────────────────────────────

export class AudioEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private channelGains: Partial<Record<ChannelId, GainNode>> = {}
  private sources: AudioNode[] = []
  private _muted = false
  private _initialized = false

  get initialized(): boolean { return this._initialized }

  async init(): Promise<void> {
    if (this._initialized) {
      await this.ctx?.resume()
      return
    }
    this.ctx = new AudioContext()
    const ctx = this.ctx

    this.masterGain = ctx.createGain()
    this.masterGain.gain.value = 1
    this.masterGain.connect(ctx.destination)

    const whiteShort = makeWhiteNoise(ctx, 2)
    const whiteHearth = makeWhiteNoise(ctx, 1)
    const pinkBuf = makePinkNoise(ctx, 3)

    // ── Rain channel ──
    const rainGain = ctx.createGain()
    rainGain.gain.value = 0.5
    this.channelGains['rain'] = rainGain
    const rainSrc = makeLoopingSource(ctx, whiteShort)
    const rainBP = ctx.createBiquadFilter()
    rainBP.type = 'bandpass'
    rainBP.frequency.value = 800
    rainBP.Q.value = 0.8
    const rainLFO = ctx.createOscillator()
    rainLFO.frequency.value = 0.1
    rainLFO.type = 'sine'
    const rainLFOGain = ctx.createGain()
    rainLFOGain.gain.value = 200
    rainLFO.connect(rainLFOGain)
    rainLFOGain.connect(rainBP.frequency)
    rainLFO.start()
    rainSrc.connect(rainBP)
    rainBP.connect(rainGain)
    rainGain.connect(this.masterGain)
    rainSrc.start()
    this.sources.push(rainSrc, rainLFO)

    // ── Hearth channel ──
    const hearthGain = ctx.createGain()
    hearthGain.gain.value = 0.5
    this.channelGains['hearth'] = hearthGain
    const hearthSrc = makeLoopingSource(ctx, whiteHearth)
    const hearthHP = ctx.createBiquadFilter()
    hearthHP.type = 'highpass'
    hearthHP.frequency.value = 1800
    hearthHP.Q.value = 1.5
    const hearthShaper = ctx.createWaveShaper()
    hearthShaper.curve = (() => {
      const n = 256
      const c = new Float32Array(n)
      for (let i = 0; i < n; i++) {
        const x = (i * 2) / n - 1
        c[i] = (Math.PI + 50) * x / (Math.PI + 50 * Math.abs(x))
      }
      return c
    })()
    hearthSrc.connect(hearthHP)
    hearthHP.connect(hearthShaper)
    hearthShaper.connect(hearthGain)
    hearthGain.connect(this.masterGain)
    hearthSrc.start()
    this.sources.push(hearthSrc)

    // ── Drone channel ──
    const droneGain = ctx.createGain()
    droneGain.gain.value = 0.5
    this.channelGains['drone'] = droneGain
    const osc1 = ctx.createOscillator()
    osc1.type = 'sine'
    osc1.frequency.value = 55
    const osc2 = ctx.createOscillator()
    osc2.type = 'triangle'
    osc2.frequency.value = 110
    osc2.detune.value = 7
    const droneSum = ctx.createGain()
    droneSum.gain.value = 0.5
    // Simple feedback delay as reverb substitute
    const droneDelay = ctx.createDelay(2.0)
    droneDelay.delayTime.value = 0.8
    const droneFb = ctx.createGain()
    droneFb.gain.value = 0.4
    osc1.connect(droneSum)
    osc2.connect(droneSum)
    droneSum.connect(droneDelay)
    droneDelay.connect(droneFb)
    droneFb.connect(droneDelay)
    droneSum.connect(droneGain)
    droneDelay.connect(droneGain)
    droneGain.connect(this.masterGain)
    osc1.start()
    osc2.start()
    this.sources.push(osc1, osc2)

    // ── Wind channel ──
    const windGain = ctx.createGain()
    windGain.gain.value = 0.5
    this.channelGains['wind'] = windGain
    const windSrc = makeLoopingSource(ctx, pinkBuf)
    const windLP = ctx.createBiquadFilter()
    windLP.type = 'lowpass'
    windLP.frequency.value = 600
    const windLP2 = ctx.createBiquadFilter()
    windLP2.type = 'lowpass'
    windLP2.frequency.value = 400
    // Tremolo
    const tremoloLFO = ctx.createOscillator()
    tremoloLFO.frequency.value = 0.08
    const tremoloDepth = ctx.createGain()
    tremoloDepth.gain.value = 0.4
    const tremoloBase = ctx.createGain()
    tremoloBase.gain.value = 0.6
    tremoloLFO.connect(tremoloDepth)
    tremoloDepth.connect(tremoloBase.gain)
    windSrc.connect(windLP)
    windLP.connect(windLP2)
    windLP2.connect(tremoloBase)
    tremoloLFO.start()
    tremoloBase.connect(windGain)
    windGain.connect(this.masterGain)
    windSrc.start()
    this.sources.push(windSrc, tremoloLFO)

    this._initialized = true
    await ctx.resume()
  }

  setChannelVolume(channel: ChannelId, value: number): void {
    const gain = this.channelGains[channel]
    if (gain && this.ctx) {
      gain.gain.setTargetAtTime(value / 100, this.ctx.currentTime, 0.05)
    }
  }

  setMuted(muted: boolean): void {
    this._muted = muted
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 1,
        this.ctx.currentTime,
        0.05,
      )
    }
  }

  get muted(): boolean { return this._muted }

  async suspend(): Promise<void> {
    if (this.ctx?.state === 'running') await this.ctx.suspend()
  }

  async resume(): Promise<void> {
    if (this.ctx?.state === 'suspended') await this.ctx.resume()
  }

  dispose(): void {
    this.sources.forEach(n => {
      try { (n as AudioBufferSourceNode | OscillatorNode).stop() } catch { /* already stopped */ }
    })
    this.sources = []
    Object.values(this.channelGains).forEach(g => g?.disconnect())
    this.channelGains = {}
    this.masterGain?.disconnect()
    this.masterGain = null
    this.ctx?.close().catch(() => undefined)
    this.ctx = null
    this._initialized = false
  }
}
