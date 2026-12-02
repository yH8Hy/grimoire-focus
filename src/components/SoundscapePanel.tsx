import { useEffect, useRef, useCallback, useState } from 'react'
import { Volume2, VolumeX, Music } from 'lucide-react'
import type { SoundscapeState, ChannelId } from '../types'
import { AudioEngine } from '../lib/soundscape'

interface Props {
  state:    SoundscapeState
  onChange: (s: SoundscapeState) => void
}

const CHANNEL_ORDER: ChannelId[] = ['rain', 'hearth', 'drone', 'wind']
const CHANNEL_ICONS: Record<ChannelId, string> = {
  rain:   '🌧️',
  hearth: '🔥',
  drone:  '🕌',
  wind:   '🍃',
}

export function SoundscapePanel({ state, onChange }: Props) {
  const engineRef  = useRef<AudioEngine | null>(null)
  const [awake, setAwake] = useState(false)

  // Sync engine volume whenever state changes
  useEffect(() => {
    const engine = engineRef.current
    if (!engine?.initialized) return
    engine.setMuted(state.muted)
    CHANNEL_ORDER.forEach(id => {
      engine.setChannelVolume(id, state.channels[id].volume)
    })
  }, [state])

  // Suspend/resume on tab visibility
  useEffect(() => {
    function onVisibility() {
      const engine = engineRef.current
      if (!engine?.initialized) return
      if (document.hidden) engine.suspend().catch(() => undefined)
      else                  engine.resume().catch(() => undefined)
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => { engineRef.current?.dispose() }
  }, [])

  // M shortcut
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }) // intentionally no deps — always see fresh handleToggleMute

  const awaken = useCallback(async () => {
    if (!engineRef.current) engineRef.current = new AudioEngine()
    await engineRef.current.init()
    setAwake(true)
    // Apply current state
    engineRef.current.setMuted(state.muted)
    CHANNEL_ORDER.forEach(id => {
      engineRef.current!.setChannelVolume(id, state.channels[id].volume)
    })
  }, [state])

  const handleToggleMute = useCallback(() => {
    if (!awake) return
    onChange({ ...state, muted: !state.muted })
  }, [awake, state, onChange])

  const handleVolume = useCallback(async (id: ChannelId, value: number) => {
    if (!awake) await awaken()
    onChange({
      ...state,
      channels: {
        ...state.channels,
        [id]: { ...state.channels[id], volume: value },
      },
    })
  }, [awake, awaken, state, onChange])

  return (
    <section aria-label="Ambient Soundscape" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xs uppercase tracking-widest text-gold flex items-center gap-1.5">
          <Music size={13} /> Soundscape
        </h2>
        <button
          onClick={awake ? handleToggleMute : awaken}
          className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs border transition-colors duration-150
                      focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian
                      ${state.muted
                        ? 'border-mist/40 text-mist hover:border-gold/40 hover:text-parchment'
                        : 'border-gold/60 text-gold hover:bg-gold/10'}`}
          aria-label={awake ? (state.muted ? 'Unmute soundscape' : 'Mute soundscape') : 'Awaken soundscape'}
          title="M"
        >
          {state.muted || !awake ? <VolumeX size={13} /> : <Volume2 size={13} />}
          {awake ? (state.muted ? 'Muted' : 'Live') : 'Awaken'}
        </button>
      </div>

      {!awake && (
        <p className="text-mist text-xs text-center py-1">
          Click Awaken to start ambient sounds
        </p>
      )}

      <div className="flex flex-col gap-3">
        {CHANNEL_ORDER.map(id => {
          const ch = state.channels[id]
          return (
            <div key={id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <label className="text-parchment/90 flex items-center gap-1.5" htmlFor={`vol-${id}`}>
                  <span aria-hidden="true">{CHANNEL_ICONS[id]}</span>
                  <span>{ch.label}</span>
                </label>
                <span className="text-mist tabular-nums">{ch.volume}%</span>
              </div>
              <input
                id={`vol-${id}`}
                type="range"
                min={0} max={100}
                value={ch.volume}
                onChange={e => handleVolume(id, Number(e.target.value))}
                className="w-full h-1.5 accent-gold cursor-pointer"
                aria-label={`${ch.label} volume: ${ch.volume}%`}
              />
            </div>
          )
        })}
      </div>
    </section>
  )
}
