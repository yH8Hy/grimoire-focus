# GrimoireFocus — Product Vision

## What It Is

GrimoireFocus is an atmospheric gothic-grimoire productivity sanctuary. It wraps proven focus techniques (Pomodoro timer, Kanban task board, Markdown notes) in a hand-illustrated spellbook aesthetic where the haunting visuals are not decoration — they carry meaning and directly enhance focus.

A practitioner opens their Grimoire, lights the Focus Altar, and works under candlelight while the ambient soundscape holds the space. Overdue tasks become *Haunted* — restless spirits that demand attention. Finishing a ritual seals the task with a golden banishment. Every interaction reinforces the metaphor without breaking the workflow.

## Core Pillars

### 1. Living Melting Candle Focus Altar
The centerpiece is a hand-painted HTML5 Canvas candle that **physically melts proportional to elapsed focus time**. The flame flickers realistically through layered compositing. Ember particles rise and fade. When the ritual completes, gold runes burst outward. The candle is never purely decorative — its state is the timer state, legible at a glance from across the room.

### 2. Procedural Web Audio Soundscape
Four synthesized ambient channels (Midnight Rain, Crackling Hearth, Cathedral Drone, Whispering Wind) are generated entirely through the Web Audio API — no audio files, no CDN, no bandwidth cost. Each channel has an individual volume slider. A master mute toggle silences everything instantly. The soundscape initializes only after user interaction, respecting browser autoplay policy.

### 3. Spellbook Kanban Board with Haunted Tasks
Tasks live in three columns: **Dormant** (backlog), **In Ritual** (in progress), and **Sealed** (done). Each task carries a title, a priority rune (Low / Medium / High), an optional due datetime, and free-form tags. Any task that is overdue or has sat in *Dormant* for more than 48 hours becomes **Haunted** — rendered with spectral shimmer and a prominent **"Bind to Altar"** button. Sealing a task plays a golden banishment animation and records it in the **Chronicle of Completed Rituals**, a persistent session log.

### 4. Markdown Grimoire Scratchpad
A full-width Markdown editor with live Preview mode, backed by `localStorage` auto-save. Notes export to `.md` or round-trip through a JSON backup format that includes the full task board state.

## Design Philosophy

The gothic aesthetic is **purposeful, not gratuitous**. Every visual element maps to a productivity concept:

| Visual | Productivity concept |
|--------|----------------------|
| Candle melting | Time remaining |
| Flame flicker | Focus intensity signal |
| Haunted task shimmer | Overdue urgency |
| Gold rune burst | Task completion reward |
| Sealed column | Done-and-archived |
| Chronicle scroll | Accomplishment record |

## Target Audience

Developers, writers, students, and knowledge workers who want their productivity environment to feel alive — people who reach for atmosphere when they sit down to do deep work.

## Hackathon Context — Kiroween 2026 (Costume Contest)

GrimoireFocus is built for the **Kiroween 2026 hackathon**, Costume Contest category. The project demonstrates how Kiro's spec-driven workflow, steering docs, custom agents, and hooks can scaffold an entire atmospheric application from zero. The `.kiro/` configuration is a first-class deliverable, not an afterthought.

## Non-Goals

- No backend, no server, no database.
- No paid APIs, no external audio files, no CDN assets beyond system fonts.
- No social features, no accounts, no telemetry.
- No mobile-native app (responsive web only).
