import { useEffect, useRef, useCallback, useState } from 'react'
import { Play, Pause, RotateCcw, Clock } from 'lucide-react'
import type { TimerState, Preset, Task } from '../types'
import { createCandleRenderer } from '../lib/candle'
import {
  toggleTimer, resetTimer, setPreset, tickTimer,
  formatTime, PRESET_LABELS, createTimerState,
} from '../lib/timer'

interface Props {
  reducedMotion: boolean
  boundTask:     Task | null
  onTimerChange: (state: TimerState) => void
  timerState:    TimerState
}

const PRESETS: Preset[] = ['deep_ritual', 'short_rest', 'long_rest', 'quick_demo', 'custom']

export function CandleAltar({ reducedMotion, boundTask, onTimerChange, timerState }: Props) {
  const canvasRef      = useRef<HTMLCanvasElement>(null)
  const timerRef       = useRef<TimerState>(timerState)
  const [customMin, setCustomMin] = useState('25')
  const [customErr, setCustomErr] = useState('')
  const announcerRef   = useRef<HTMLDivElement>(null)

  // Keep ref in sync for the renderer closure
  useEffect(() => { timerRef.current = timerState }, [timerState])

  // Announce phase changes to screen readers
  useEffect(() => {
    if (!announcerRef.current) return
    const labels: Record<string, string> = {
      running:   'Ritual started',
      paused:    'Ritual paused',
      idle:      'Ritual reset',
      completed: 'Ritual complete — well done, Spellcaster',
    }
    announcerRef.current.textContent = labels[timerState.phase] ?? ''
  }, [timerState.phase])

  // Canvas renderer
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const renderer = createCandleRenderer(canvas, () => timerRef.current, reducedMotion)
    renderer.start()
    return () => renderer.stop()
  }, [reducedMotion])

  // Interval tick
  useEffect(() => {
    if (timerState.phase !== 'running') return
    const id = setInterval(() => {
      onTimerChange(tickTimer(timerRef.current))
    }, 1000)
    return () => clearInterval(id)
  }, [timerState.phase, onTimerChange])

  // Space shortcut
  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.code === 'Space') {
        e.preventDefault()
        onTimerChange(toggleTimer(timerRef.current))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onTimerChange])

  const handleToggle = useCallback(() => {
    onTimerChange(toggleTimer(timerRef.current))
  }, [onTimerChange])

  const handleReset = useCallback(() => {
    onTimerChange(resetTimer(timerRef.current))
  }, [onTimerChange])

  const handlePreset = useCallback((preset: Preset) => {
    if (preset === 'custom') {
      const mins = parseInt(customMin, 10)
      if (isNaN(mins) || mins < 1 || mins > 99) {
        setCustomErr('Enter 1–99 minutes')
        return
      }
      setCustomErr('')
      onTimerChange(setPreset(createTimerState(), preset, mins))
    } else {
      setCustomErr('')
      onTimerChange(setPreset(createTimerState(), preset))
    }
  }, [customMin, onTimerChange])

  const { phase, remainingSeconds } = timerState
  const isRunning = phase === 'running'
  const isActive  = phase === 'running' || phase === 'paused'

  return (
    <section className="flex flex-col items-center gap-4" aria-label="Focus Altar">
      {/* Visually hidden live region */}
      <div
        ref={announcerRef}
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      />

      {/* Canvas */}
      <div className="relative">
        <canvas
          ref={canvasRef}
          width={220}
          height={300}
          aria-label={`Melting candle focus timer — ${formatTime(remainingSeconds)} remaining`}
          className="rounded-lg"
          style={{ background: '#0b0912' }}
        />
        {/* Timer overlay badge */}
        <div className="absolute bottom-3 left-0 right-0 flex justify-center pointer-events-none">
          <span className="font-display text-2xl text-gold tabular-nums tracking-widest bg-obsidian/85 px-3.5 py-0.5 rounded-full border border-gold/40 shadow-lg">
            {formatTime(remainingSeconds)}
          </span>
        </div>
      </div>

      {/* Bound task badge */}
      {boundTask && (
        <div className="w-full px-3 py-2 bg-plum border border-teal/40 rounded-lg text-sm text-teal text-center truncate animate-fade-in">
          🕯️ <span className="font-semibold">{boundTask.title}</span>
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-2">
        <button
          onClick={handleToggle}
          disabled={phase === 'completed'}
          className="flex items-center gap-2 px-5 py-2 bg-gold text-obsidian font-semibold rounded
                     hover:brightness-110 active:scale-95 transition-all duration-150
                     disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian"
          aria-label={isRunning ? 'Pause ritual' : 'Start ritual'}
        >
          {isRunning
            ? <><Pause size={16} /> Pause</>
            : <><Play  size={16} /> {phase === 'paused' ? 'Resume' : 'Begin'}</>
          }
        </button>
        {isActive && (
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 border border-ink-border text-parchment rounded
                       hover:bg-plum transition-colors duration-150
                       focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian"
            aria-label="Reset timer"
          >
            <RotateCcw size={16} />
          </button>
        )}
        {phase === 'completed' && (
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 bg-teal/20 border border-teal text-teal rounded
                       hover:bg-teal/30 transition-colors duration-150
                       focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian"
          >
            <RotateCcw size={16} /> New Ritual
          </button>
        )}
      </div>

      {/* Preset selector */}
      <div className="w-full">
        <div className="flex items-center gap-1 mb-2 text-mist text-xs font-display uppercase tracking-wider">
          <Clock size={12} /> Preset
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESETS.map(p => (
            <button
              key={p}
              onClick={() => handlePreset(p)}
              disabled={isActive}
              className={`px-2 py-1.5 rounded text-xs font-display uppercase tracking-wide transition-colors duration-150
                          focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian
                          disabled:opacity-40
                          ${timerState.preset === p
                            ? 'bg-gold/20 border border-gold text-gold'
                            : 'border border-ink-border text-mist hover:border-gold/50 hover:text-parchment'}`}
            >
              {p === 'deep_ritual'  && '25m Deep Ritual'}
              {p === 'short_rest'   && '5m Short Rest'}
              {p === 'long_rest'    && '15m Long Rest'}
              {p === 'quick_demo'   && '10s Demo ⚡'}
              {p === 'custom'       && 'Custom'}
            </button>
          ))}
        </div>
        {timerState.preset === 'custom' && (
          <div className="mt-2 flex gap-2 items-center">
            <input
              type="number"
              min={1} max={99}
              value={customMin}
              onChange={e => { setCustomMin(e.target.value); setCustomErr('') }}
              className="w-20 px-2 py-1 bg-obsidian border border-ink-border text-parchment rounded text-sm
                         focus:border-gold focus:outline-none"
              aria-label="Custom minutes"
              placeholder="min"
              disabled={isActive}
            />
            <span className="text-mist text-xs">minutes</span>
            {customErr && <span className="text-crimson text-xs">{customErr}</span>}
          </div>
        )}
        {/* Preset label display */}
        <div className="mt-2 text-center text-mist text-xs">
          {PRESET_LABELS[timerState.preset]}
        </div>
      </div>
    </section>
  )
}
