# 🕯️ GrimoireFocus

**An atmospheric gothic-grimoire productivity sanctuary** — Pomodoro timer, Kanban board, and Markdown notes wrapped in a hand-illustrated spellbook aesthetic where every visual element carries meaning.

Built for **Kiroween 2026** (Costume Contest category), demonstrating Kiro CLI's spec-driven workflow from zero to a fully functional, testable app.

---

## Features

| Feature | Details |
|---------|---------|
| **Living Candle Altar** | HTML5 Canvas candle that physically melts as focus time drains. Realistic flame flicker via layered compositing; ember particles rise and fade; gold rune burst on ritual completion. |
| **Spellbook Kanban** | Three columns: Dormant → In Ritual → Sealed. Tasks become *Haunted* (spectral shimmer + 👻) when overdue or dormant for 48h+. One-click **Bind to Altar** ties a haunted task to the active timer. |
| **Procedural Soundscape** | Four ambient channels (Midnight Rain, Crackling Hearth, Cathedral Drone, Whispering Wind) synthesized entirely in the Web Audio API — zero audio files, zero CDN fetches. |
| **Markdown Grimoire** | Full-width Markdown editor with live Preview mode, `localStorage` auto-save, `.md` export, and full JSON backup/restore (tasks + chronicle + notes). |
| **Chronicle of Rituals** | Persistent session log of every sealed task with priority, tags, preset used, and duration. |
| **Accessibility** | WCAG AA contrast, keyboard navigation, `prefers-reduced-motion` support, in-app High Contrast toggle, screen-reader live regions on the timer and haunted badges. |

---

## Quick Start

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest + fast-check PBT suite
npm run build      # Production build → dist/
```

> **Requires** Node 18+ and npm 9+.

The build produces a fully self-contained `dist/` directory. No backend, no CDN, no runtime fetches. Deploy to any static host or open `dist/index.html` directly.

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Space` | Play / Pause the focus ritual |
| `M` | Toggle soundscape mute |

---

## Project Structure

```
grimoire-focus/
├── .kiro/
│   ├── steering/          # design-system.md, product.md, tech.md
│   ├── specs/             # Kiro spec files
│   ├── hooks/             # Event-driven automation hooks
│   └── agents/            # Custom Kiro agents
├── src/
│   ├── components/
│   │   ├── CandleAltar.tsx      # Canvas timer + preset selector
│   │   ├── SpellbookBoard.tsx   # Kanban board + task CRUD + chronicle
│   │   ├── SoundscapePanel.tsx  # Web Audio channel sliders
│   │   └── Scratchpad.tsx       # Markdown editor + import/export
│   ├── lib/
│   │   ├── timer.ts       # Pure state machine (no React)
│   │   ├── tasks.ts       # Task logic + haunting rules (no React)
│   │   ├── candle.ts      # Canvas rendering loop
│   │   ├── soundscape.ts  # Web Audio synthesis engine
│   │   └── storage.ts     # localStorage abstraction (versioned)
│   ├── __tests__/
│   │   └── grimoire.test.ts   # Vitest + fast-check PBT suite
│   ├── types.ts           # Shared TypeScript types
│   ├── App.tsx            # Layout wiring + global state
│   └── main.tsx           # React entry point
├── index.html
├── vite.config.ts
├── tailwind.config.ts
└── package.json
```

---

## How Kiro CLI Was Used

GrimoireFocus was built spec-first with Kiro CLI as the primary development environment:

- **Steering docs** (`.kiro/steering/`) define the design system, product vision, and technical rules as persistent context. Every code generation session inherits these constraints automatically, ensuring consistent colors, typography, component patterns, and dependency policy across all files.

- **Spec-driven workflow** (`.kiro/specs/`) decomposed the application into discrete, reviewable tasks before any code was written. Each spec task was implemented and checked in sequence, preventing scope drift.

- **Custom agent** (`.kiro/agents/`) configured a Grimoire-aware agent with condensed design-system context for rapid UI iteration without re-explaining the aesthetic on every prompt.

- **Hooks** (`.kiro/hooks/`) automate quality gates — the `post-file-save` hook runs the TypeScript compiler and reports errors inline; a `pre-task-complete` hook requires tests to pass before a spec task is marked done.

- **Property-Based Tests** (`src/__tests__/grimoire.test.ts`) use `fast-check` to verify timer state machine invariants (tick monotonicity, melt ratio bounds, format contracts), task haunting logic (sealed tasks never haunted, overdue always haunted), and `localStorage` round-trip fidelity across arbitrary data shapes. These run in Vitest with a jsdom environment — no browser required.

---

## License

[MIT](LICENSE) © 2026 GrimoireFocus contributors
