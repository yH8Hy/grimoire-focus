import type { TimerState, TimerPhase, Preset } from '../types'

// ─── Preset durations ────────────────────────────────────────────────────────

export const PRESET_LABELS: Record<Preset, string> = {
  deep_ritual: 'Deep Ritual (25m)',
  short_rest:  'Short Rest (5m)',
  long_rest:   'Long Rest (15m)',
  quick_demo:  'Quick Demo (10s)',
  custom:      'Custom',
}

export function presetToSeconds(preset: Preset, customMinutes: number): number {
  switch (preset) {
    case 'deep_ritual': return 25 * 60
    case 'short_rest':  return  5 * 60
    case 'long_rest':   return 15 * 60
    case 'quick_demo':  return 10
    case 'custom':      return Math.max(1, Math.min(99, customMinutes)) * 60
  }
}

// ─── Default state ───────────────────────────────────────────────────────────

export function createTimerState(): TimerState {
  const preset: Preset = 'deep_ritual'
  const totalSeconds = presetToSeconds(preset, 25)
  return {
    phase:            'idle',
    preset,
    customMinutes:    25,
    totalSeconds,
    remainingSeconds: totalSeconds,
    boundTaskId:      null,
  }
}

// ─── Pure state transitions ──────────────────────────────────────────────────

export function toggleTimer(state: TimerState): TimerState {
  const { phase } = state
  if (phase === 'idle' || phase === 'paused') {
    return { ...state, phase: 'running' }
  }
  if (phase === 'running') {
    return { ...state, phase: 'paused' }
  }
  return state
}

export function tickTimer(state: TimerState): TimerState {
  if (state.phase !== 'running') return state
  const next = state.remainingSeconds - 1
  if (next <= 0) {
    return { ...state, remainingSeconds: 0, phase: 'completed' }
  }
  return { ...state, remainingSeconds: next }
}

export function resetTimer(state: TimerState): TimerState {
  const totalSeconds = presetToSeconds(state.preset, state.customMinutes)
  return {
    ...state,
    phase:            'idle',
    totalSeconds,
    remainingSeconds: totalSeconds,
  }
}

export function setPreset(
  state: TimerState,
  preset: Preset,
  customMinutes?: number,
): TimerState {
  const mins = customMinutes ?? state.customMinutes
  const totalSeconds = presetToSeconds(preset, mins)
  return {
    ...state,
    phase:            'idle',
    preset,
    customMinutes:    mins,
    totalSeconds,
    remainingSeconds: totalSeconds,
  }
}

export function bindTask(state: TimerState, taskId: string | null): TimerState {
  return { ...state, boundTaskId: taskId }
}

// ─── Derived values ──────────────────────────────────────────────────────────

/** Returns fraction of wax remaining: 1.0 = full candle, 0.0 = burned down. */
export function getMeltRatio(state: TimerState): number {
  if (state.totalSeconds === 0) return 1
  const ratio = state.remainingSeconds / state.totalSeconds
  return Math.max(0, Math.min(1, ratio))
}

/** Formats seconds as MM:SS. */
export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
}

export function isActive(phase: TimerPhase): boolean {
  return phase === 'running' || phase === 'paused'
}
