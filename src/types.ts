// ─── Enumerations ────────────────────────────────────────────────────────────

export type Priority   = 'low' | 'medium' | 'high'
export type TaskStatus = 'dormant' | 'in_ritual' | 'sealed'
export type TimerPhase = 'idle' | 'running' | 'paused' | 'completed'
export type Preset     = 'deep_ritual' | 'short_rest' | 'long_rest' | 'quick_demo' | 'custom'

// ─── Task ────────────────────────────────────────────────────────────────────

export interface Task {
  id:        string
  title:     string
  status:    TaskStatus
  priority:  Priority
  dueAt:     string | null   // ISO-8601 or null
  tags:      string[]
  createdAt: string          // ISO-8601
  updatedAt: string          // ISO-8601
  sealedAt:  string | null   // ISO-8601 or null
}

// ─── Ritual Chronicle ────────────────────────────────────────────────────────

export interface RitualRecord {
  taskId:          string
  title:           string
  priority:        Priority
  tags:            string[]
  sealedAt:        string
  presetLabel:     string
  durationSeconds: number
}

// ─── Timer ───────────────────────────────────────────────────────────────────

export interface TimerState {
  phase:            TimerPhase
  preset:           Preset
  customMinutes:    number       // 1–99; used only when preset === 'custom'
  totalSeconds:     number
  remainingSeconds: number
  boundTaskId:      string | null
}

// ─── Soundscape ──────────────────────────────────────────────────────────────

export type ChannelId = 'rain' | 'hearth' | 'drone' | 'wind'

export interface AudioChannel {
  id:     ChannelId
  label:  string
  volume: number   // 0–100
}

export interface SoundscapeState {
  channels: Record<ChannelId, AudioChannel>
  muted:    boolean
}

// ─── App Settings ────────────────────────────────────────────────────────────

export interface AppSettings {
  reducedMotion: boolean
  highContrast:  boolean
}

// ─── Grimoire Backup ─────────────────────────────────────────────────────────

export interface GrimoireBackup {
  exportedAt: string
  version:    number
  tasks:      Task[]
  chronicle:  RitualRecord[]
  scratchpad: string
}

// ─── Persisted Store ─────────────────────────────────────────────────────────

export interface PersistedStore {
  version:    number
  tasks:      Task[]
  chronicle:  RitualRecord[]
  scratchpad: string
  soundscape: SoundscapeState
  settings:   AppSettings
}
