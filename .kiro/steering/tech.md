# GrimoireFocus — Technical Stack & Rules

## Canonical Stack

| Layer | Choice | Notes |
|-------|--------|-------|
| Framework | React 19 | Functional components, hooks only |
| Language | TypeScript 5.x (strict) | `"strict": true`, no `any` |
| Build | Vite | `base: './'` — mandatory for static deployment |
| Styling | Tailwind CSS v4 (or v3 with clean config) | CSS custom properties for theme tokens |
| Animation | HTML5 Canvas 2D | Timer candle rendering loop |
| Audio | Web Audio API | Zero external audio files |
| Icons | Lucide React | No other icon libraries |
| Testing | Vitest + fast-check | Unit + Property-Based Testing |
| State persistence | `localStorage` | No IndexedDB, no backend |

## Vite Configuration

```ts
// vite.config.ts — mandatory settings
export default defineConfig({
  base: './',          // relative paths — required for static hosting
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
})
```

`base: './'` **must never be removed**. It enables deployment to any subdirectory or file:// origin.

## TypeScript Rules

- `tsconfig.json` must include `"strict": true`.
- No `as any` casts. Use type guards or discriminated unions instead.
- All exported functions must have explicit return types.
- Pure logic modules (timer state machine, task logic) must be in `.ts` files with no React imports — this keeps them testable without a DOM.

## State Management

- No Redux, no Zustand, no external state library.
- React `useState` + `useReducer` + `useContext` only.
- All `localStorage` reads/writes go through a single `src/lib/storage.ts` module.
- State shape must be versioned: `{ version: number, data: AppState }`. On version mismatch, migrate or reset gracefully.

## Canvas Rendering

- One `<canvas>` element, one `requestAnimationFrame` loop, managed in `src/lib/candle.ts`.
- The loop **must** cancel via `cancelAnimationFrame` when the component unmounts (React strict-mode safe).
- Canvas draws must be pure given the same timer state — no side effects inside the draw function.

## Web Audio API Rules

- All sound synthesis in `src/lib/audio.ts`.
- `AudioContext` must be created (or resumed) only inside a user-gesture handler — never on module load.
- Zero external audio files. All sounds are synthesized from oscillators, noise buffers, and filter chains.
- Audio nodes must be disconnected and the context suspended when the user mutes or navigates away.

## Testing Rules

- Test runner: `vitest` via `npm test`.
- Property-Based Tests use `fast-check` (`fc.property`, `fc.assert`).
- Pure state-machine logic (timer transitions, task haunting rules) **must** have PBT coverage.
- Minimum covered modules: `src/lib/timer.ts`, `src/lib/tasks.ts`, `src/lib/storage.ts`.
- Tests live in `src/__tests__/`. File naming: `<module>.test.ts`.
- `npm test -- --run` must pass with zero failures before any task is marked complete.

## Build Rules

- `npm run build` must produce a `dist/` directory with no TypeScript errors and no Vite warnings about missing modules.
- Bundle must be self-contained: no runtime fetches for fonts, audio, or data.
- Google Fonts are acceptable via a `<link>` in `index.html` for Cinzel (display) only. Body font uses system stack.

## Dependency Policy

- **Allowed additions**: `lucide-react`, `fast-check`, `vitest`, `@vitejs/plugin-react`, `tailwindcss`, any `@types/*`.
- **Not allowed**: audio libraries (Tone.js, Howler), state management libraries, CSS-in-JS runtimes, animation libraries (Framer Motion, GSAP), any library that makes network requests at runtime.

## CRITICAL: `.kiro/` Must Always Be Tracked

**Never add `.kiro` or `.kiro/` to `.gitignore`.**

The `.kiro/` directory contains steering docs, specs, agents, and hooks that are first-class project artifacts. Excluding them from version control defeats the purpose of spec-driven development. Any automated tool or script that modifies `.gitignore` must preserve this invariant.

## File Layout (target)

```
grimoire-focus/
├── .kiro/
│   ├── steering/
│   ├── specs/grimoire-focus/
│   ├── hooks/
│   └── agents/
├── src/
│   ├── components/
│   │   ├── altar/        # CandleAltar, TimerControls
│   │   ├── board/        # SpellbookBoard, TaskCard, HauntedBadge
│   │   ├── grimoire/     # GrimoireScratchpad
│   │   ├── soundscape/   # SoundscapePanel
│   │   └── ui/           # shared primitives
│   ├── lib/
│   │   ├── timer.ts      # pure state machine
│   │   ├── tasks.ts      # pure task logic + haunting rules
│   │   ├── audio.ts      # Web Audio synthesis
│   │   ├── candle.ts     # Canvas rendering
│   │   └── storage.ts    # localStorage abstraction
│   ├── hooks/            # React custom hooks
│   ├── types/            # shared TypeScript types
│   └── __tests__/
├── public/
├── index.html
├── vite.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
├── LICENSE
└── .gitignore
```
