# GrimoireFocus — Requirements

Format: EARS (Easy Approach to Requirements Syntax)
Notation: WHEN <trigger> THE SYSTEM SHALL <response> [UNLESS <exception>]

---

## 1. Living Melting Candle Focus Altar

### 1.1 Canvas Candle Rendering

**REQ-1.1.1** WHILE a focus session is active, THE SYSTEM SHALL render a melting wax candle on an HTML5 Canvas element where the visible wax column height is proportional to the fraction of session time remaining (full height at t=0, zero height at t=duration).

**REQ-1.1.2** WHILE a focus session is active, THE SYSTEM SHALL animate a multi-layer flickering flame above the candle using at least two composited canvas shapes with per-frame opacity and scale variation driven by a seeded noise function or randomized sinusoid.

**REQ-1.1.3** WHILE a focus session is active, THE SYSTEM SHALL emit rising ember particle effects (minimum 5 simultaneous particles) that originate near the flame tip, drift upward with slight horizontal drift, fade in opacity, and are removed when they exit the canvas bounds.

**REQ-1.1.4** WHEN a session completes (timer reaches 00:00), THE SYSTEM SHALL trigger a golden rune burst animation on the canvas — radiating outward from the candle position — lasting approximately 1.5 seconds before the canvas resets to a full, unlit candle.

**REQ-1.1.5** WHEN the Reduced Motion setting is active, THE SYSTEM SHALL freeze the flame to a static shape, suppress ember particles, and replace the rune burst with an instant gold border flash of 150ms duration, while still melting the wax column proportionally.

**REQ-1.1.6** THE SYSTEM SHALL cancel the `requestAnimationFrame` loop via `cancelAnimationFrame` when the Altar component unmounts, with no memory leaks or dangling references.

**REQ-1.1.7** THE SYSTEM SHALL provide an `aria-label` on the canvas element and a visually-hidden `aria-live="polite"` region that announces timer state changes (started, paused, completed, reset) to screen readers.

### 1.2 Timer Controls & Presets

**REQ-1.2.1** THE SYSTEM SHALL offer the following preset durations selectable before or after resetting a session:

| Preset label | Duration |
|---|---|
| Deep Ritual | 25 minutes |
| Short Rest | 5 minutes |
| Long Rest | 15 minutes |
| Quick Demo | 10 seconds |
| Custom | User-entered whole number of minutes (1–99) |

**REQ-1.2.2** WHEN the user selects a preset, THE SYSTEM SHALL update the displayed duration and reset the candle to full height WITHOUT starting the timer.

**REQ-1.2.3** WHEN the user selects the Custom preset, THE SYSTEM SHALL display a numeric input field accepting integers from 1 to 99 inclusive; invalid input SHALL be rejected with an inline validation message and the timer SHALL NOT start.

**REQ-1.2.4** WHEN the timer is in the Idle state, THE SYSTEM SHALL display a **Start Ritual** button; activating it SHALL transition the timer to Running.

**REQ-1.2.5** WHEN the timer is in the Running state, THE SYSTEM SHALL display a **Pause** button; activating it SHALL transition the timer to Paused, freezing all canvas animation at its current frame.

**REQ-1.2.6** WHEN the timer is in the Paused state, THE SYSTEM SHALL display a **Resume** button; activating it SHALL transition the timer back to Running.

**REQ-1.2.7** THE SYSTEM SHALL display a **Reset** button in Running and Paused states; activating it SHALL transition the timer to Idle, restore the candle to full height, and retain the current preset selection.

**REQ-1.2.8** WHEN the user presses the `Space` key and no text input is focused, THE SYSTEM SHALL toggle between Start/Resume and Pause as appropriate for the current timer state.

**REQ-1.2.9** THE SYSTEM SHALL display the remaining time as `MM:SS` (or `SS` for durations under one minute), updating every second while Running.

**REQ-1.2.10** WHEN the currently active task is bound to the Altar (see REQ-3.4), THE SYSTEM SHALL display that task's title beneath the timer display while the session is Running or Paused.

---

## 2. Procedural Web Audio Soundscape

### 2.1 Synthesis Channels

**REQ-2.1.1** THE SYSTEM SHALL implement four independent ambient audio channels, each synthesized entirely via the Web Audio API with zero external audio files:

| Channel | Synthesis technique |
|---|---|
| Midnight Rain | White noise buffer through a bandpass filter with slow LFO modulation on frequency |
| Crackling Hearth | Noise bursts through a high-pass filter with randomized amplitude envelopes simulating crackle |
| Cathedral Drone | Two detuned oscillators (sine + triangle) an octave apart, reverb via ConvolverNode or delay feedback |
| Whispering Wind | Pink-approximated noise through a low-pass filter with slow amplitude tremolo |

**REQ-2.1.2** THE SYSTEM SHALL provide an individual volume slider (range 0–100, default 50) for each channel, with label and current value displayed.

**REQ-2.1.3** THE SYSTEM SHALL provide a master **Mute / Unmute** toggle that suspends all audio output immediately; pressing `M` while no text input is focused SHALL toggle mute state.

**REQ-2.1.4** WHEN the user first interacts with the soundscape panel (slider move or toggle click), THE SYSTEM SHALL create or resume the `AudioContext` to comply with browser autoplay policy; it SHALL NOT create `AudioContext` on module load or page load.

**REQ-2.1.5** WHEN the browser tab becomes hidden (`visibilitychange` event), THE SYSTEM SHALL suspend the `AudioContext`; WHEN the tab becomes visible again, THE SYSTEM SHALL resume it if it was playing before.

**REQ-2.1.6** THE SYSTEM SHALL disconnect all audio nodes and close or suspend the `AudioContext` when the Soundscape component unmounts.

---

## 3. Spellbook Task Board & Haunted Tasks

### 3.1 Board Structure

**REQ-3.1.1** THE SYSTEM SHALL display three task columns:

| Column key | Display label | Semantic meaning |
|---|---|---|
| `dormant` | Dormant | Backlog / not yet started |
| `in_ritual` | In Ritual | Actively being worked on |
| `sealed` | Sealed | Completed |

**REQ-3.1.2** Each column SHALL display its task count in the column header.

### 3.2 Task Data Model

**REQ-3.2.1** Each task SHALL contain the following fields:

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string (UUID) | Yes | Generated on creation |
| `title` | string | Yes | 1–200 characters |
| `column` | `'dormant' \| 'in_ritual' \| 'sealed'` | Yes | Current board position |
| `priority` | `'low' \| 'medium' \| 'high'` | Yes | Displayed as a priority rune |
| `dueAt` | ISO-8601 datetime string | No | Optional deadline |
| `tags` | string[] | Yes | Zero or more; each tag 1–30 chars |
| `createdAt` | ISO-8601 datetime string | Yes | Set on creation |
| `updatedAt` | ISO-8601 datetime string | Yes | Updated on any field change |
| `isHaunted` | boolean | Yes | Derived and cached; see REQ-3.3 |
| `sealedAt` | ISO-8601 datetime string | No | Set when moved to `sealed` |

### 3.3 Haunted Task Rules

**REQ-3.3.1** A task SHALL be considered **Haunted** if ANY of the following conditions are true:
- The task is in `dormant` or `in_ritual` column AND `dueAt` is in the past.
- The task is in `dormant` column AND `createdAt` is more than 48 hours in the past AND `updatedAt` is more than 48 hours in the past.

**REQ-3.3.2** THE SYSTEM SHALL recompute haunted status on every render tick (not just on task updates) so that tasks become Haunted based on current wall-clock time without requiring a user action.

**REQ-3.3.3** WHEN a task is Haunted, THE SYSTEM SHALL render it with the haunted visual treatment: animated teal border shimmer, spectral background tint, and a 👻 badge in the card's top-right corner.

**REQ-3.3.4** WHEN the Reduced Motion setting is active, THE SYSTEM SHALL replace the border shimmer animation with a static teal border and suppress all pulse keyframes on haunted cards.

### 3.4 Bind to Altar

**REQ-3.4.1** WHEN a task is Haunted, THE SYSTEM SHALL display a **"Bind to Altar"** button on the task card.

**REQ-3.4.2** WHEN the user activates **"Bind to Altar"**, THE SYSTEM SHALL record that task as the currently bound task; the timer display SHALL show the task's title (see REQ-1.2.10); if the task is in `dormant`, it SHALL be automatically moved to `in_ritual`.

**REQ-3.4.3** THE SYSTEM SHALL allow at most one task to be bound to the Altar at a time; binding a new task SHALL unbind the previous one (without changing its column).

### 3.5 Task CRUD

**REQ-3.5.1** THE SYSTEM SHALL provide an **Add Spell** button per column that opens an inline form or modal with inputs for all required and optional task fields.

**REQ-3.5.2** THE SYSTEM SHALL validate that `title` is non-empty before allowing task creation; it SHALL display an inline error on empty submit.

**REQ-3.5.3** THE SYSTEM SHALL provide a move action on each task card to advance the task to the next column (`dormant` → `in_ritual` → `sealed`) or to move it back one column.

**REQ-3.5.4** WHEN a task is moved to `sealed`, THE SYSTEM SHALL:
1. Set `sealedAt` to current time.
2. Play a golden banishment animation (card flashes gold and fades out over 400ms; Reduced Motion: instant removal).
3. Add a Chronicle entry (see REQ-3.6).
4. Remove the task card from the board columns; it is accessible only through the Chronicle.

**REQ-3.5.5** THE SYSTEM SHALL provide an edit action on each task card that reopens the task form pre-filled with current values.

**REQ-3.5.6** THE SYSTEM SHALL provide a delete action on each task card with a confirmation prompt before permanent removal.

### 3.6 Chronicle of Completed Rituals

**REQ-3.6.1** THE SYSTEM SHALL maintain a Chronicle: an append-only log of sealed tasks stored in `localStorage`, persisted across sessions.

**REQ-3.6.2** THE SYSTEM SHALL provide a **Chronicle** toggle or drawer that lists all sealed tasks with title, priority, tags, `sealedAt` timestamp, and the preset duration of the focus session active at time of sealing (if any).

**REQ-3.6.3** THE SYSTEM SHALL display the total count of sealed tasks in the Chronicle toggle button.

### 3.7 Demo Tasks & Reset

**REQ-3.7.1** WHEN the app loads for the first time (no task data in `localStorage`), THE SYSTEM SHALL pre-load a set of demo tasks representative of the gothic-productivity theme (minimum 5 tasks spread across all three columns, with at least 2 Haunted tasks constructed with past due dates).

**REQ-3.7.2** THE SYSTEM SHALL provide a **"Load Demo Grimoire"** button that replaces current task state with the demo set after a confirmation prompt.

**REQ-3.7.3** THE SYSTEM SHALL provide a **"Clear All Spells"** button that removes all tasks and Chronicle entries after a confirmation prompt.

---

## 4. Grimoire Scratchpad

**REQ-4.1** THE SYSTEM SHALL provide a Markdown text editor backed by a `<textarea>` with monospace font, minimum 200px height, expanding to fill available vertical space.

**REQ-4.2** THE SYSTEM SHALL provide a **Preview** toggle that renders the Markdown content as formatted HTML (headings, bold, italic, lists, code blocks, blockquotes) in a styled parchment panel.

**REQ-4.3** THE SYSTEM SHALL auto-save scratchpad content to `localStorage` with debounce of no more than 1000ms after the last keystroke; content SHALL survive page reload.

**REQ-4.4** THE SYSTEM SHALL provide an **Export .md** button that triggers a browser download of the scratchpad content as a UTF-8 `.md` file named `grimoire-<ISO-date>.md`.

**REQ-4.5** THE SYSTEM SHALL provide an **Export Backup** button that downloads a JSON file containing scratchpad content AND the full current task board state (all tasks + Chronicle) as `grimoire-backup-<ISO-date>.json`.

**REQ-4.6** THE SYSTEM SHALL provide an **Import Backup** file input that accepts the JSON backup format, validates its structure, and restores scratchpad + task state after a confirmation prompt; invalid files SHALL display an error message.

---

## 5. Accessibility & Polish

**REQ-5.1** THE SYSTEM SHALL provide a **Reduced Motion** toggle in the UI settings panel that mirrors `prefers-reduced-motion: reduce`; when enabled, all decorative animations SHALL be suppressed as described per-feature above.

**REQ-5.2** THE SYSTEM SHALL provide a **High Contrast** toggle that applies the HC color overrides from the design system to the entire UI.

**REQ-5.3** THE SYSTEM SHALL provide a **Keyboard Shortcuts** help modal (triggered by `?` key or a help button) listing all active shortcuts:

| Shortcut | Action |
|---|---|
| `Space` | Start / Pause / Resume timer |
| `M` | Toggle mute |
| `?` | Open / close keyboard help |

**REQ-5.4** THE SYSTEM SHALL ensure all interactive controls are reachable by `Tab` key in a logical order and display a visible focus ring (gold outline) in keyboard navigation mode.

**REQ-5.5** THE SYSTEM SHALL meet WCAG AA contrast ratio requirements (4.5:1 for body text, 3:1 for large text) for all foreground/background combinations using the design system tokens.

**REQ-5.6** THE SYSTEM SHALL be responsive and usable at viewport widths from 320px to 2560px; no horizontal scroll shall occur on any viewport wider than 320px.

**REQ-5.7** THE SYSTEM SHALL persist the Reduced Motion, High Contrast, soundscape volumes, and selected preset in `localStorage` so user preferences survive page reload.

---

## 6. Non-Functional Requirements

**REQ-6.1 Performance** THE SYSTEM SHALL maintain 60fps canvas rendering during active sessions on a mid-range desktop (Chrome/Firefox on Intel i5-class hardware); the rAF callback SHALL complete in under 8ms per frame.

**REQ-6.2 Storage** THE SYSTEM SHALL store all state within a single versioned `localStorage` key (`grimoire-focus-v1`); total stored payload SHALL not exceed 500KB under normal use (< 500 tasks).

**REQ-6.3 Startup** THE SYSTEM SHALL complete initial render and restore persisted state within 2 seconds on a 3G network (assets loaded; this is a client-side-only app with no data fetch on start).

**REQ-6.4 Zero Backend** THE SYSTEM SHALL make zero network requests at runtime except for the Google Fonts stylesheet preloaded in `index.html`. All features SHALL function fully offline after first asset load.

**REQ-6.5 Build** `npm run build` SHALL produce a `dist/` with no TypeScript type errors and no Vite unresolved-module warnings. `npm test -- --run` SHALL pass with zero test failures.
