import type { PersistedStore, Task, RitualRecord, SoundscapeState, AppSettings } from '../types'
import { getDemoTasks } from './tasks'

export const STORAGE_KEY = 'grimoire-focus-v1'
export const CURRENT_VERSION = 1

export function defaultSoundscape(): SoundscapeState {
  return {
    channels: {
      rain:   { id: 'rain',   label: 'Midnight Rain',    volume: 50 },
      hearth: { id: 'hearth', label: 'Crackling Hearth', volume: 50 },
      drone:  { id: 'drone',  label: 'Cathedral Drone',  volume: 40 },
      wind:   { id: 'wind',   label: 'Whispering Wind',  volume: 35 },
    },
    muted: false,
  }
}

export function defaultSettings(): AppSettings {
  return { reducedMotion: false, highContrast: false }
}

export function defaultStore(): PersistedStore {
  return {
    version:   CURRENT_VERSION,
    tasks:     getDemoTasks(),
    chronicle: [],
    scratchpad: `# My Grimoire\n\nWelcome to your *gothic productivity sanctuary*.\n\nRecord your thoughts, plans, and arcane discoveries here.\n`,
    soundscape: defaultSoundscape(),
    settings:  defaultSettings(),
  }
}

export function loadStore(): PersistedStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultStore()
    const parsed = JSON.parse(raw) as PersistedStore
    if (typeof parsed?.version !== 'number' || parsed.version !== CURRENT_VERSION) {
      return defaultStore()
    }
    // Merge defaults for any fields added in future versions
    return {
      ...defaultStore(),
      ...parsed,
      soundscape: { ...defaultSoundscape(), ...parsed.soundscape },
      settings:   { ...defaultSettings(),   ...parsed.settings },
    }
  } catch {
    return defaultStore()
  }
}

export function saveStore(store: PersistedStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch (e) {
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      console.warn('[GrimoireFocus] localStorage quota exceeded — state not saved.')
    }
  }
}

export function clearStore(): void {
  localStorage.removeItem(STORAGE_KEY)
}

// ─── Partial update helpers ──────────────────────────────────────────────────

export function saveTasks(tasks: Task[]): void {
  const s = loadStore()
  saveStore({ ...s, tasks })
}

export function saveChronicle(chronicle: RitualRecord[]): void {
  const s = loadStore()
  saveStore({ ...s, chronicle })
}

export function saveScratchpad(text: string): void {
  const s = loadStore()
  saveStore({ ...s, scratchpad: text })
}

export function saveSoundscape(soundscape: SoundscapeState): void {
  const s = loadStore()
  saveStore({ ...s, soundscape })
}

export function saveSettings(settings: AppSettings): void {
  const s = loadStore()
  saveStore({ ...s, settings })
}
