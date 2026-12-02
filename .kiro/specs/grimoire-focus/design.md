# GrimoireFocus — Architecture & Design

## Component Tree

```
App
├── AppProviders                     # ThemeContext, TimerContext, TaskContext, AudioContext
├── AppHeader                        # App title, settings toggles (Reduced Motion, High Contrast, Help)
├── AppLayout                        # Responsive 1→2→3 column grid
│   ├── AltarPanel                   # col-1
│   │   ├── CandleAltar              # <canvas> + rAF loop
│   │   ├── TimerDisplay             # MM:SS readout + bound task title
│   │   ├── TimerControls            # Start/Pause/Resume/Reset buttons
│   │   ├── PresetSelector           # Preset radio buttons + Custom input
│   │   └── SoundscapePanel          # 4 channel sliders + master mute
│   ├── BoardPanel                   # col-2
│   │   ├── SpellbookBoard           # 3-column Kanban layout
│   │   │   ├── BoardColumn (×3)     # dormant / in_ritual / sealed
│   │   │   │   ├── ColumnHeader     # label + task count
│   │   │   │   ├── TaskCard (×n)    # see TaskCard below
│   │   │   │   └── AddSpellButton   # opens TaskForm
│   │   │   └── TaskForm             # modal/inline create & edit
│   │   ├── ChronicleDrawer          # sealed task log toggle
│   │   └── BoardActions             # Load Demo / Clear All
│   └── GrimoirePanel                # col-3
│       ├── GrimoireScratchpad       # textarea + preview toggle
│       └── GrimoireActions          # Export .md / Export Backup / Import Backup
├── KeyboardShortcutsModal           # ? key or help button
└── ToastRegion                      # aria-live announcement region
```

### TaskCard sub-tree

```
TaskCard
├── HauntedBadge          # 👻 visible only when isHaunted; role="status"
├── PriorityRune          # pill: Low / Medium / High
├── TaskTitle             # h3, text-parchment
├── TagList               # zero or more tag pills
├── DueDateLabel          # formatted dueAt, red if overdue
├── BindToAltarButton     # visible only when isHaunted
└── CardActions           # Move forward / Move back / Edit / Delete
```

---

## TypeScript Data Models

All types live in `src/types/index.ts`.

```ts
// ─── Enumerations ────────────────────────────────────────────────────────────

export type Priority = 'low' | 'medium' | 'high';
export type Column   = 'dormant' | 'in_ritual' | 'sealed';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';
export type Preset = 'deep_ritual' | 'short_rest' | 'long_rest' | 'quick_demo' | 'custom';

// ─── Task ────────────────────────────────────────────────────────────────────

export interface Task {
  id: string;               // UUID v4
  title: string;            // 1–200 chars
  column: Column;
  priority: Priority;
  dueAt: string | null;     // ISO-8601 or null
  tags: string[];           // each 1–30 chars
  createdAt: string;        // ISO-8601
  updatedAt: string;        // ISO-8601
  isHaunted: boolean;       // derived; recomputed each render tick
  sealedAt: string | null;  // ISO-8601 or null; set when column → 'sealed'
}

export interface ChronicleEntry {
  taskId: string;
  title: string;
  priority: Priority;
  tags: string[];
  sealedAt: string;         // ISO-8601
  sessionPreset: Preset | null;
  sessionDurationSeconds: number | null;
}

// ─── Timer ───────────────────────────────────────────────────────────────────

export interface TimerState {
  status: TimerStatus;
  preset: Preset;
  customMinutes: number;    // 1–99; only used when preset === 'custom'
  totalSeconds: number;     // derived from preset / customMinutes
  remainingSeconds: number;
  boundTaskId: string | null;
}

// ─── Soundscape ──────────────────────────────────────────────────────────────

export type ChannelId = 'rain' | 'hearth' | 'drone' | 'wind';

export interface ChannelState {
  id: ChannelId;
  label: string;
  volume: number;           // 0–100
}

export interface SoundscapeState {
  channels: Record<ChannelId, ChannelState>;
  muted: boolean;
}

// ─── Grimoire Scratchpad ─────────────────────────────────────────────────────

export interface GrimoireState {
  content: string;          // raw Markdown
  previewMode: boolean;
}

// ─── App State (root) ────────────────────────────────────────────────────────

export interface AppState {
  tasks: Task[];
  chronicle: ChronicleEntry[];
  timer: TimerState;
  soundscape: SoundscapeState;
  grimoire: GrimoireState;
  preferences: {
    reducedMotion: boolean;
    highContrast: boolean;
  };
}

// ─── Persisted Envelope ──────────────────────────────────────────────────────

export interface PersistedStore {
  version: number;          // bump on breaking schema change
  data: AppState;
}

// ─── Backup file format ──────────────────────────────────────────────────────

export interface GrimoireBackup {
  exportedAt: string;       // ISO-8601
  version: number;
  tasks: Task[];
  chronicle: ChronicleEntry[];
  grimoire: GrimoireState;
}
```

---

## Pure State Machine Modules

These files have **no React imports**. They are pure TypeScript functions that accept state and return new state, making them trivially testable with Vitest and fast-check.

### `src/lib/timer.ts`

```ts
// Exported types used by the state machine
export type TimerAction =
  | { type: 'START' }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'RESET' }
  | { type: 'TICK' }                        // called every second by useTimer hook
  | { type: 'SET_PRESET'; preset: Preset; customMinutes?: number }
  | { type: 'BIND_TASK'; taskId: string | null }
  | { type: 'COMPLETE' };                   // fired by TICK when remainingSeconds hits 0

// presetToSeconds(preset, customMinutes) → number
// timerReducer(state: TimerState, action: TimerAction) → TimerState
// formatTime(seconds: number) → string  ("MM:SS")
// candleFraction(state: TimerState) → number  (0.0–1.0, 1=full)
```

**State transition table:**

| Current status | Action | Next status |
|---|---|---|
| `idle` | `START` | `running` |
| `running` | `PAUSE` | `paused` |
| `running` | `TICK` (remaining > 0) | `running` |
| `running` | `TICK` (remaining = 1) | `completed` |
| `paused` | `RESUME` | `running` |
| `running` \| `paused` | `RESET` | `idle` |
| `completed` | `RESET` | `idle` |
| any | `SET_PRESET` | `idle` (always resets) |
| any | `BIND_TASK` | unchanged |

Illegal transitions (e.g. `START` while `running`) are **no-ops** — return state unchanged.

### `src/lib/tasks.ts`

```ts
// computeIsHaunted(task: Task, now: Date) → boolean
//   Implements REQ-3.3.1 exactly; now is injected for testability.

// applyHauntedStatus(tasks: Task[], now: Date) → Task[]
//   Maps tasks through computeIsHaunted.

// createTask(fields: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'isHaunted' | 'sealedAt'>) → Task
//   Generates id (crypto.randomUUID), timestamps, isHaunted: false, sealedAt: null.

// moveTask(tasks: Task[], taskId: string, targetColumn: Column, now: Date) → Task[]
//   Returns new tasks array with column updated. If targetColumn === 'sealed',
//   sets sealedAt = now.toISOString(). Recomputes isHaunted for moved task.

// bindTask(tasks: Task[], taskId: string, now: Date) → Task[]
//   Moves task to 'in_ritual' if currently 'dormant'. Does not change other columns.

// getDemoTasks(now: Date) → Task[]
//   Returns the fixed demo set with deterministic IDs for snapshot testing.
```

### `src/lib/storage.ts`

```ts
// STORAGE_KEY = 'grimoire-focus-v1'
// CURRENT_VERSION = 1

// loadState() → AppState | null
//   Reads and JSON-parses STORAGE_KEY. Returns null on parse error or version mismatch.
//   On version mismatch: logs warning, returns null (caller should use defaultState).

// saveState(state: AppState) → void
//   Wraps in PersistedStore envelope and serializes to STORAGE_KEY.
//   Catches and logs QuotaExceededError without throwing.

// clearState() → void
//   Removes STORAGE_KEY.

// migrateState(raw: unknown) → AppState | null
//   Validates shape of raw data, returns null if invalid.
//   Extend with version-specific migrations as schema evolves.
```

---

## Web Audio Synthesis Graph

All implemented in `src/lib/audio.ts`. No React imports. The module exports an `AudioEngine` class.

```
AudioContext
│
├── MasterGainNode (mute: gain 0 or 1)
│   │
│   ├── RainChannel
│   │   WhiteNoiseBufferSource (looping 2s buffer)
│   │   → BandpassFilter (freq: 800Hz, Q: 0.8)
│   │   → LFO-modulated frequency (SineOscillator → FrequencyParam, 0.1Hz, ±200Hz)
│   │   → ChannelGainNode (0–1, controlled by slider)
│   │   → MasterGainNode
│   │
│   ├── HearthChannel
│   │   WhiteNoiseBufferSource (looping 1s buffer)
│   │   → HighPassFilter (freq: 2000Hz, Q: 1.5)
│   │   → RandomAmplitudeEnvelopeNode (custom ScriptProcessor or WaveShaper chain)
│   │   → ChannelGainNode
│   │   → MasterGainNode
│   │
│   ├── DroneChannel
│   │   OscillatorNode (sine, 55Hz)  ─┐
│   │   OscillatorNode (triangle, 110Hz, detune +7¢) ─┤
│   │                                  → SumGainNode
│   │                                  → ConvolverNode (impulse-generated reverb)
│   │   → ChannelGainNode
│   │   → MasterGainNode
│   │
│   └── WindChannel
│       PinkApproxNoiseSource (white noise → three cascaded LowPassFilters)
│       → TremoloLFO (SineOscillator → GainNode.gain, 0.08Hz, depth 0.4)
│       → ChannelGainNode
│       → MasterGainNode
│
└── AudioContext.destination
```

### AudioEngine API

```ts
class AudioEngine {
  // Call only inside a user gesture handler:
  async init(): Promise<void>

  setChannelVolume(channel: ChannelId, value: number): void  // 0–100 → 0.0–1.0 gain
  setMuted(muted: boolean): void                             // ramps master gain 0↔1 in 50ms
  suspend(): Promise<void>
  resume(): Promise<void>
  dispose(): void                                            // disconnect all nodes
}
```

**Noise buffer generation** (called once at init, stored as `AudioBuffer`):

```ts
function createWhiteNoiseBuffer(ctx: AudioContext, durationSeconds: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, sampleRate * durationSeconds, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}
```

Pink noise approximation: apply the Paul Kellet filter chain (3-pole IIR) to white noise samples during buffer generation.

---

## Canvas Rendering Loop

Implemented in `src/lib/candle.ts`. Exports a `startCandleLoop` function that takes a canvas ref and a getter for current `TimerState`.

```ts
export interface CandleRenderer {
  start(): void;
  stop(): void;    // calls cancelAnimationFrame — React strict-mode safe
}

export function createCandleRenderer(
  canvas: HTMLCanvasElement,
  getState: () => TimerState,
  reducedMotion: boolean
): CandleRenderer
```

### Draw layers (bottom to top, each frame)

1. **Background** — fill `#0b0912`, draw subtle vignette radial gradient.
2. **Wax column** — rounded rect, height = `candleFraction(state) * MAX_WAX_HEIGHT`. Color gradient from `#f5e6c8` (top) to `#c4a882` (bottom). Melt drips: 2–3 sinusoidal edge deformations on the sides.
3. **Flame** (skipped if `reducedMotion`):
   - Inner flame: ellipse, color `#fff7e0`, compositing `source-over`.
   - Outer glow: larger ellipse, color `rgba(245,158,11,0.4)`, compositing `lighter`.
   - Flicker: each frame add noise offset to width/height within ±15% using `sin(t * 7.3) + sin(t * 13.1)` as cheap noise.
4. **Ember particles** (skipped if `reducedMotion`): array of `{x, y, vx, vy, life, maxLife}`. Each frame: update positions, reduce life, draw filled circles `rgba(245,158,11, life/maxLife)`, spawn new ones probabilistically.
5. **Gold rune burst** (triggered on `status === 'completed'`): expand ring of 8 rune glyphs (Unicode alchemical symbols or simple line art) radiating outward with fade.
6. **Timer text overlay**: `remainingSeconds` as `MM:SS` centered above candle, font `Cinzel 2rem`, color `#d4af37`.

### React hook wiring

```ts
// src/hooks/useCandleRenderer.ts
useEffect(() => {
  if (!canvasRef.current) return;
  const renderer = createCandleRenderer(canvasRef.current, getTimerState, reducedMotion);
  renderer.start();
  return () => renderer.stop();   // cleanup on unmount or dep change
}, [reducedMotion]);
```

---

## Correctness Properties for fast-check PBT

These properties must be encoded as `fc.assert(fc.property(...))` tests in `src/__tests__/`.

### Timer state machine (`timer.test.ts`)

| Property ID | Description |
|---|---|
| `P-T1` | For any valid `TimerState`, `timerReducer(state, action)` returns a state whose `remainingSeconds` is always in `[0, totalSeconds]`. |
| `P-T2` | Applying `TICK` N times to a Running state from `remainingSeconds = N` always produces `status === 'completed'` with `remainingSeconds === 0`. |
| `P-T3` | `RESET` from any status always produces `status === 'idle'` with `remainingSeconds === totalSeconds`. |
| `P-T4` | `SET_PRESET` from any status always produces `status === 'idle'`. |
| `P-T5` | `formatTime(s)` for any integer `s` in `[0, 5999]` always returns a string matching `/^\d{2}:\d{2}$/`. |
| `P-T6` | `candleFraction(state)` always returns a value in `[0, 1]` for any valid `TimerState`. |
| `P-T7` | Illegal transitions (e.g., `START` when already `running`) are no-ops: state identity is preserved. |

### Task haunting rules (`tasks.test.ts`)

| Property ID | Description |
|---|---|
| `P-K1` | A sealed task (`column === 'sealed'`) is **never** Haunted regardless of `dueAt` or age. |
| `P-K2` | A task with `dueAt` in the future and `createdAt` within 48 hours is **never** Haunted. |
| `P-K3` | A task with `dueAt` set to any time strictly before `now` and `column !== 'sealed'` is **always** Haunted. |
| `P-K4` | `applyHauntedStatus(tasks, now)` preserves array length and task IDs in original order. |
| `P-K5` | `createTask` always produces a task where `id` is a non-empty string, `createdAt === updatedAt`, and `isHaunted === false`. |
| `P-K6` | `moveTask` to `'sealed'` always sets `sealedAt` to a non-null ISO string; moving to any other column keeps `sealedAt` as it was. |

### Storage (`storage.test.ts`)

| Property ID | Description |
|---|---|
| `P-S1` | `saveState(state)` followed by `loadState()` returns a state deeply equal to the original for any valid `AppState`. |
| `P-S2` | `loadState()` on a corrupted or missing key always returns `null` without throwing. |
| `P-S3` | `migrateState` on any object missing required fields returns `null`. |
| `P-S4` | `loadState()` on a stored envelope with `version !== CURRENT_VERSION` returns `null`. |

---

## WCAG Contrast Token Pairs (required verification)

| Foreground token | Background token | Minimum ratio | Context |
|---|---|---|---|
| `--color-parchment` (#e8dcc8) | `--color-obsidian` (#0b0912) | 4.5:1 | Body text |
| `--color-gold` (#d4af37) | `--color-obsidian` (#0b0912) | 4.5:1 | Headings, buttons |
| `--color-teal` (#5eead4) | `--color-obsidian` (#0b0912) | 4.5:1 | Links, haunted badges |
| `--color-ember` (#f59e0b) | `--color-obsidian` (#0b0912) | 3:1 | Large icon (flame) |
| `--color-crimson` (#e11d48) | `--color-obsidian` (#0b0912) | 3:1 | High-priority rune |
| `--color-parchment` (#e8dcc8) | `--color-plum` (#161224) | 4.5:1 | Card body text |
| `--color-gold` (#d4af37) | `--color-plum` (#161224) | 4.5:1 | Card headings |
| `#000000` (obsidian text) | `--color-gold` (#d4af37) | 4.5:1 | Primary button label |
