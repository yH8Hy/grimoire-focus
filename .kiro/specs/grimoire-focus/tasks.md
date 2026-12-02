# GrimoireFocus — Implementation Tasks

Each task is self-contained and builds on the previous. Mark a task `[x]` only after `npm test -- --run` passes with zero failures.

---

## Task 1 — Project Scaffold & Tooling

**Goal**: Runnable Vite + React 19 + TypeScript (strict) project with Tailwind CSS, Vitest, and fast-check installed and configured.

- [ ] 1.1 Init project: `npm create vite@latest . -- --template react-ts`
- [ ] 1.2 Install runtime deps: `lucide-react`
- [ ] 1.3 Install dev deps: `tailwindcss @tailwindcss/vite` (v4) or `tailwindcss postcss autoprefixer` (v3), `vitest @vitest/ui jsdom @testing-library/react @testing-library/jest-dom fast-check`
- [ ] 1.4 Configure `vite.config.ts`: set `base: './'`, add `test: { environment: 'jsdom', globals: true }`
- [ ] 1.5 Configure `tsconfig.json`: ensure `"strict": true`, `"target": "ES2022"`, path alias `@/*` → `src/*`
- [ ] 1.6 Configure Tailwind: add all design system color tokens as theme extensions or CSS custom properties; include `Cinzel` font reference
- [ ] 1.7 Add `index.html`: Google Fonts `<link>` for Cinzel (weights 400, 700), app root `<div id="root">`
- [ ] 1.8 Add `src/types/index.ts` with the full type definitions from `design.md`
- [ ] 1.9 Verify: `npm run build` succeeds, `npm test -- --run` passes (zero tests = zero failures)

**Acceptance**: `dist/` exists, TypeScript reports zero errors, test run exits 0.

---

## Task 2 — Pure Timer State Machine

**Goal**: Complete `src/lib/timer.ts` with all exports and passing unit + PBT tests.

- [ ] 2.1 Implement `presetToSeconds(preset, customMinutes)` — returns total seconds for each preset (Deep Ritual=1500, Short Rest=300, Long Rest=900, Quick Demo=10, Custom=`customMinutes*60`)
- [ ] 2.2 Implement `timerReducer(state, action)` covering all transitions in the state table from `design.md`; illegal transitions are no-ops
- [ ] 2.3 Implement `formatTime(seconds)` — returns `"MM:SS"` string, zero-padded
- [ ] 2.4 Implement `candleFraction(state)` — returns `remainingSeconds / totalSeconds`, clamped to `[0, 1]`; returns `1` when status is `idle`
- [ ] 2.5 Implement `defaultTimerState()` — returns initial `TimerState` with preset `deep_ritual`
- [ ] 2.6 Write `src/__tests__/timer.test.ts`:
  - Unit tests for all state transitions (happy path + no-op guards)
  - `formatTime` edge cases: 0s, 59s, 60s, 3599s
  - PBT properties P-T1 through P-T7 from `design.md`

**Acceptance**: `npm test -- --run` passes; all PBT properties hold over 1000 examples each.

---

## Task 3 — Pure Task Logic & Haunting Rules

**Goal**: Complete `src/lib/tasks.ts` with all exports and passing unit + PBT tests.

- [ ] 3.1 Implement `computeIsHaunted(task, now)` — exact logic from REQ-3.3.1
- [ ] 3.2 Implement `applyHauntedStatus(tasks, now)` — maps tasks through `computeIsHaunted`
- [ ] 3.3 Implement `createTask(fields)` — generates UUID, timestamps, sets `isHaunted: false`, `sealedAt: null`
- [ ] 3.4 Implement `moveTask(tasks, taskId, targetColumn, now)` — updates column, sets `sealedAt` if sealing, recomputes `isHaunted`
- [ ] 3.5 Implement `bindTask(tasks, taskId, now)` — moves dormant task to `in_ritual`, leaves others unchanged
- [ ] 3.6 Implement `getDemoTasks(now)` — returns 5+ demo tasks with gothic-flavored titles, spread across all columns, with at least 2 having `dueAt` in the past relative to `now`
- [ ] 3.7 Write `src/__tests__/tasks.test.ts`:
  - Unit tests for each function including edge cases (empty array, unknown taskId)
  - PBT properties P-K1 through P-K6 from `design.md`

**Acceptance**: `npm test -- --run` passes; PBT properties hold over 1000 examples each.

---

## Task 4 — Storage Layer

**Goal**: Complete `src/lib/storage.ts` and passing tests.

- [ ] 4.1 Implement `loadState()` — reads `localStorage`, validates version, returns `AppState | null`
- [ ] 4.2 Implement `saveState(state)` — wraps in `PersistedStore`, serializes; catches `QuotaExceededError`
- [ ] 4.3 Implement `clearState()` — removes the storage key
- [ ] 4.4 Implement `migrateState(raw)` — validates required shape fields, returns `null` on failure
- [ ] 4.5 Implement `defaultAppState()` — returns a full `AppState` with demo tasks loaded (calls `getDemoTasks`)
- [ ] 4.6 Write `src/__tests__/storage.test.ts`:
  - Mock `localStorage` using `vitest` fake storage or `jsdom` built-in
  - PBT properties P-S1 through P-S4 from `design.md`

**Acceptance**: `npm test -- --run` passes.

---

## Task 5 — App Shell, Context Providers & Routing

**Goal**: Working app shell that loads/saves state, provides contexts, applies theme classes.

- [ ] 5.1 Create `src/hooks/useAppState.ts` — `useReducer`-based root state hook that calls `loadState` on mount, `saveState` on every state change (debounced 500ms)
- [ ] 5.2 Create context providers: `TimerContext`, `TaskContext`, `SoundscapeContext`, `PreferencesContext` in `src/hooks/`
- [ ] 5.3 Create `src/components/ui/` primitives: `Button`, `Input`, `Textarea`, `Modal`, `Slider`, `Badge`, `Tag` — all styled to design system spec
- [ ] 5.4 Create `AppHeader` with app title ("GrimoireFocus"), Reduced Motion toggle, High Contrast toggle, Keyboard Help button
- [ ] 5.5 Create `AppLayout` responsive grid: single column mobile → 2-col md → 3-col xl
- [ ] 5.6 Apply theme classes on `<html>`: add `.hc` when High Contrast active; apply CSS custom property overrides via `index.css`
- [ ] 5.7 Create `KeyboardShortcutsModal` — triggered by `?` key; lists Space, M, ? shortcuts; traps focus; restores focus on close
- [ ] 5.8 Create `ToastRegion` — `aria-live="polite"` region for screen reader announcements
- [ ] 5.9 Verify app renders without console errors; `npm run build` succeeds

**Acceptance**: App renders with header and empty panels; High Contrast and Reduced Motion toggles visibly change styles; `npm test -- --run` passes.

---

## Task 6 — Candle Altar & Timer UI

**Goal**: Fully functional melting candle timer with all controls and Canvas animation.

- [ ] 6.1 Implement `src/lib/candle.ts` — `createCandleRenderer` with all 6 draw layers from `design.md`; `start()`/`stop()` with `cancelAnimationFrame` cleanup
- [ ] 6.2 Create `src/hooks/useCandleRenderer.ts` — wires canvas ref to `createCandleRenderer`, respects `reducedMotion`
- [ ] 6.3 Create `CandleAltar` component — `<canvas>` with `aria-label`, visually-hidden live region wired to timer status changes
- [ ] 6.4 Create `TimerDisplay` component — `MM:SS` countdown using `formatTime`; bound task title shown when present
- [ ] 6.5 Create `PresetSelector` component — radio buttons for all 5 presets; Custom shows numeric input (1–99) with inline validation
- [ ] 6.6 Create `TimerControls` component — Start/Pause/Resume/Reset buttons driven by `timerReducer` dispatch; `Space` keyboard shortcut
- [ ] 6.7 Wire `useEffect` tick: `setInterval` every 1s when Running, dispatches `TICK`, clears on pause/stop/unmount
- [ ] 6.8 Connect `AltarPanel` — compose all altar sub-components within the panel
- [ ] 6.9 Verify: 10s Quick Demo completes, candle melts from full to zero, gold burst fires, timer resets to Idle

**Acceptance**: Timer cycle works end-to-end; `npm test -- --run` passes; `npm run build` succeeds.

---

## Task 7 — Procedural Web Audio Soundscape

**Goal**: All four synthesized channels, volume controls, and mute toggle functional.

- [ ] 7.1 Implement `AudioEngine` class in `src/lib/audio.ts` — full synthesis graph from `design.md`
  - `createWhiteNoiseBuffer` and pink-noise approximation
  - Rain, Hearth, Drone, Wind channel construction
  - Master gain + per-channel gain nodes
- [ ] 7.2 Create `src/hooks/useAudioEngine.ts` — initializes `AudioEngine` on first user gesture, exposes channel volume setters and mute toggle; suspends/resumes on `visibilitychange`; disposes on unmount
- [ ] 7.3 Create `SoundscapePanel` component:
  - Four labeled channel sliders (0–100, default 50)
  - Master Mute button with `M` keyboard shortcut
  - Shows a "click to awaken" state before first interaction
- [ ] 7.4 Connect `SoundscapePanel` to `SoundscapeContext` so volume values persist to `localStorage`
- [ ] 7.5 Verify in browser: all four channels audible, sliders adjust volume, mute silences all, page-hidden suspends audio

**Acceptance**: Manual browser test passes; `npm test -- --run` passes (audio unit tested via mock `AudioContext`).

---

## Task 8 — Spellbook Task Board & Haunted Tasks

**Goal**: Full three-column Kanban with Haunted task logic, Chronicle, and demo data.

- [ ] 8.1 Create `BoardColumn` component — header with count, scrollable task list, `AddSpellButton`
- [ ] 8.2 Create `TaskForm` modal/inline — fields: title (required), priority (required), dueAt (optional datetime-local input), tags (comma-separated input that splits into array)
- [ ] 8.3 Create `TaskCard` component — displays all fields; applies `.haunted` class and animations when `isHaunted`; shows `HauntedBadge` with `role="status"`; `BindToAltarButton` visible when haunted
- [ ] 8.4 Create `PriorityRune` pill component — Low/Medium/High with correct design system colors
- [ ] 8.5 Wire `BindToAltarButton` — dispatches `bindTask` to task context and `BIND_TASK` to timer context
- [ ] 8.6 Wire move-forward / move-back actions on `TaskCard`; seal animation (goldBurst CSS class → 400ms → remove card)
- [ ] 8.7 Create `ChronicleDrawer` — toggle button with sealed-task count badge; drawer lists Chronicle entries newest-first with title, priority, tags, `sealedAt`, session info
- [ ] 8.8 Create `BoardActions` bar — "Load Demo Grimoire" (confirmation → replaces tasks with `getDemoTasks`) and "Clear All Spells" (confirmation → clears tasks + Chronicle)
- [ ] 8.9 Create `SpellbookBoard` — composes all board components; recomputes `isHaunted` on every render via `applyHauntedStatus(tasks, new Date())`
- [ ] 8.10 Verify: demo tasks load on first visit with 2+ Haunted; Bind to Altar works; Sealing fires animation and adds to Chronicle; Reduced Motion replaces animation with instant removal

**Acceptance**: All task CRUD flows work; `npm test -- --run` passes; `npm run build` succeeds.

---

## Task 9 — Grimoire Scratchpad

**Goal**: Markdown editor with preview, auto-save, export, and import.

- [ ] 9.1 Create `GrimoireScratchpad` component — `<textarea>` with monospace font, min-height 200px, fills available space
- [ ] 9.2 Add Write/Preview toggle — Preview renders Markdown to HTML using a minimal parser (handle headings, bold, italic, lists, code, blockquote) or `marked`/`micromark` if permitted by dependency policy (lightweight, no network, MIT license — acceptable)
- [ ] 9.3 Wire auto-save — debounce 1000ms, dispatches to `GrimoireContext` → `saveState`; content survives page reload
- [ ] 9.4 Implement `GrimoireActions`:
  - **Export .md** — `Blob` download, filename `grimoire-<YYYY-MM-DD>.md`
  - **Export Backup** — `Blob` download of `GrimoireBackup` JSON, filename `grimoire-backup-<YYYY-MM-DD>.json`
  - **Import Backup** — file input, reads JSON, calls `migrateState` for validation, confirmation prompt, restores state
- [ ] 9.5 Style scratchpad panel to design system (parchment-toned preview, ink-border inputs)
- [ ] 9.6 Verify: type content, reload page → content restored; export downloads correct files; import restores tasks and notes

**Acceptance**: Auto-save and all export/import flows work; `npm test -- --run` passes; `npm run build` succeeds.

---

## Task 10 — Accessibility, Polish & Final Validation

**Goal**: WCAG AA compliance, Reduced Motion + High Contrast verified, all keyboard shortcuts wired, zero console errors, clean build.

- [ ] 10.1 Audit all interactive elements for keyboard reachability and visible focus rings (gold outline); fix any gaps
- [ ] 10.2 Verify WCAG contrast for all token pairs in the table in `design.md` using a contrast checker; fix any failures
- [ ] 10.3 Test Reduced Motion mode: flame frozen, particles gone, haunted shimmer static, seal animation instant
- [ ] 10.4 Test High Contrast mode: all HC token overrides applied; re-verify contrast in HC mode
- [ ] 10.5 Verify `Space` shortcut toggles timer; `M` toggles mute; `?` opens/closes help modal — all while no text input is focused
- [ ] 10.6 Verify `prefers-reduced-motion: reduce` media query also suppresses animations (use DevTools emulation)
- [ ] 10.7 Check responsive layout at 320px, 768px, 1024px, 1280px viewports — no horizontal scroll
- [ ] 10.8 Open browser console: zero errors, zero warnings on load and during all interactions
- [ ] 10.9 Run `npm test -- --run` — all tests pass with zero failures, including all fast-check PBT properties
- [ ] 10.10 Run `npm run build` — zero TypeScript errors, zero Vite unresolved-module warnings, `dist/` produced
- [ ] 10.11 Smoke test `dist/` by serving with `npx serve dist` and opening in browser — full app functional from file-relative paths

**Acceptance**: All checklist items above pass. The project is ready for Kiroween 2026 submission.

---

## Summary Checklist

| Task | Module | Key deliverable |
|---|---|---|
| 1 | Scaffold | Vite + TS + Tailwind + Vitest configured |
| 2 | `timer.ts` | Pure state machine + PBT |
| 3 | `tasks.ts` | Haunting rules + PBT |
| 4 | `storage.ts` | Versioned persistence + PBT |
| 5 | App shell | Context providers + UI primitives |
| 6 | Altar | Canvas candle + Timer UI |
| 7 | Audio | Web Audio synthesis |
| 8 | Board | Kanban + Haunted tasks |
| 9 | Grimoire | Markdown editor + backup |
| 10 | Polish | A11y + keyboard + clean build |
