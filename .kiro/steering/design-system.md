# GrimoireFocus — Gothic Grimoire Design System

## Color Palette

All colors are defined as CSS custom properties on `:root` and as Tailwind theme tokens.

| Token | Hex | Usage |
|-------|-----|-------|
| `--color-obsidian` | `#0b0912` | Primary background, deepest layer |
| `--color-plum` | `#161224` | Secondary background, card surfaces |
| `--color-ink-border` | `#2d2445` | Borders, dividers, inset outlines |
| `--color-gold` | `#d4af37` | Primary accent: headings, runes, CTA buttons, completion bursts |
| `--color-teal` | `#5eead4` | Secondary accent: spectral effects, haunted shimmer, links |
| `--color-ember` | `#f59e0b` | Flame, ember particles, warning states |
| `--color-crimson` | `#e11d48` | Curse state, destructive actions, high-priority rune |
| `--color-parchment` | `#e8dcc8` | Body text on dark backgrounds |
| `--color-mist` | `#9d8fb0` | Secondary text, placeholders, metadata |

### High Contrast Overrides

When `.hc` is applied to `<html>`, override with:

| Token | HC value |
|-------|----------|
| `--color-obsidian` | `#000000` |
| `--color-parchment` | `#ffffff` |
| `--color-gold` | `#ffe066` |
| `--color-teal` | `#00ffea` |
| `--color-ember` | `#ffb300` |
| `--color-crimson` | `#ff3366` |
| `--color-ink-border` | `#6644aa` |

All text/background combinations must meet **WCAG AA** (4.5:1 for normal text, 3:1 for large text). Verify with the design token pairs listed in `design.md`.

## Typography

### Display / Headings

- **Font**: Cinzel (Google Fonts, loaded via `<link>` in `index.html`), fallback: Georgia, serif.
- **Weights**: 400 (regular), 700 (bold).
- **Usage**: App title, section headers, timer preset labels, column headers.
- **Letter-spacing**: `0.05em` minimum; `0.12em` for the app title.
- **Text transform**: `uppercase` for column headers and preset labels.

### Body / UI

- **Font**: System UI stack — `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`.
- **Weight**: 400 normal, 600 semi-bold for emphasis.
- **Usage**: Task titles, descriptions, button labels, slider labels, Markdown editor content.

### Monospace

- **Font**: `ui-monospace, 'Cascadia Code', 'Fira Code', monospace`.
- **Usage**: Markdown preview code blocks, tag pills, keyboard shortcut hints.

### Scale

| Name | Size | Line height |
|------|------|-------------|
| `text-xs` | 0.75rem | 1rem |
| `text-sm` | 0.875rem | 1.25rem |
| `text-base` | 1rem | 1.5rem |
| `text-lg` | 1.125rem | 1.75rem |
| `text-xl` | 1.25rem | 1.75rem |
| `text-2xl` | 1.5rem | 2rem |
| `text-3xl` | 1.875rem | 2.25rem |
| `text-4xl` | 2.25rem | 2.5rem |

## Spacing & Layout

- Base unit: `4px` (Tailwind default).
- Page padding: `px-4 py-4` (mobile), `px-8 py-6` (md+).
- Section gap: `gap-6` (mobile), `gap-8` (lg+).
- Card padding: `p-4` (mobile), `p-5` (md+).
- Border radius: `rounded-lg` (8px) for cards, `rounded-full` for pills/badges, `rounded` (4px) for buttons.
- Max content width: `max-w-7xl mx-auto`.

### Responsive Breakpoints (Tailwind defaults)

| Name | Min-width |
|------|-----------|
| `sm` | 640px |
| `md` | 768px |
| `lg` | 1024px |
| `xl` | 1280px |

**Layout strategy**: Single column on mobile. Two columns (altar + board) on `md`. Three columns (altar | board | grimoire) on `xl`.

## Iconography

- Library: **Lucide React** exclusively.
- Size defaults: `16px` (`size-4`) inline, `20px` (`size-5`) buttons, `24px` (`size-6`) section headers.
- Icons are always accompanied by a visible label **or** an `aria-label` on the parent button.
- Icon color inherits from text color; use `text-gold` class for accent icons.

## Component Aesthetic Rules

### Cards (Task cards, panel surfaces)

```
background: var(--color-plum)
border: 1px solid var(--color-ink-border)
border-radius: 8px
box-shadow: 0 2px 8px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.03)
```

### Buttons

- **Primary (ritual)**: `bg-gold text-obsidian font-semibold` — gold fill, dark text.
- **Secondary (spectral)**: `border border-ink-border text-parchment bg-transparent hover:bg-plum`.
- **Destructive (curse)**: `bg-crimson text-white`.
- **Ghost**: No border, no background, `text-mist hover:text-parchment`.
- All buttons: `rounded px-4 py-2 transition-colors duration-150`.
- Focus ring: `focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian`.

### Inputs & Textareas

```
background: rgba(11,9,18,0.8)
border: 1px solid var(--color-ink-border)
color: var(--color-parchment)
border-radius: 4px
padding: 0.5rem 0.75rem
focus: border-color: var(--color-gold), outline: none
```

### Priority Rune Pills

| Priority | Style |
|----------|-------|
| Low | `border border-teal text-teal` |
| Medium | `border border-ember text-ember` |
| High | `border border-crimson text-crimson bg-crimson/10` |

### Haunted Task Styling

Haunted tasks receive the `.haunted` class which applies:
- Animated teal border shimmer: `box-shadow: 0 0 8px var(--color-teal), 0 0 16px rgba(94,234,212,0.3)` pulsing at 2s.
- Background: `rgba(94,234,212,0.05)`.
- A `👻` or spectral SVG badge in the top-right corner.
- **Reduced Motion**: Replace pulse animation with a static teal border — no animation.

## Animations & Motion

### Principles

- Motion must carry **meaning** — candle melt = time passing, gold burst = completion, shimmer = urgency.
- Duration: micro-interactions 150ms, task transitions 300ms, candle/flame continuous 60fps via `rAF`.
- Easing: `ease-in-out` for state transitions, `ease-out` for entrances, `ease-in` for exits.

### Reduced Motion

When `prefers-reduced-motion: reduce` **or** the user toggles the in-app Reduced Motion switch:

- Candle: Freeze flame to a static shape; no flicker, no particle rise.
- Haunted shimmer: Static border, no pulse.
- Task seal animation: Instant opacity change instead of burst.
- All CSS `animation` and `transition` on decorative elements: `animation: none; transition: none`.
- Timer countdown number and progress still update (they are functional, not decorative).

### Keyframe Library

```css
@keyframes flicker {
  0%, 100% { opacity: 1; transform: scaleX(1); }
  25%       { opacity: 0.92; transform: scaleX(0.97) skewX(-1deg); }
  50%       { opacity: 0.96; transform: scaleX(1.02) skewX(1deg); }
  75%       { opacity: 0.90; transform: scaleX(0.98); }
}

@keyframes hauntedPulse {
  0%, 100% { box-shadow: 0 0 6px var(--color-teal), 0 0 12px rgba(94,234,212,0.2); }
  50%       { box-shadow: 0 0 12px var(--color-teal), 0 0 24px rgba(94,234,212,0.4); }
}

@keyframes goldBurst {
  0%   { opacity: 1; transform: scale(1); }
  60%  { opacity: 0.8; transform: scale(1.4); }
  100% { opacity: 0; transform: scale(2.0); }
}

@keyframes fadeSlideIn {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}
```

## Accessibility Checklist

- All interactive elements reachable by `Tab`; focus rings visible at all times in keyboard mode.
- Color is never the **only** differentiator — priority uses both color and a text label.
- All `<canvas>` elements have an `aria-label` and a visually hidden live region announcing timer state changes.
- Haunted tasks include `role="status"` on their badge for screen reader announcement.
- Modal dialogs trap focus and restore it on close.
- WCAG AA contrast verified for all foreground/background token pairs:
  - `--color-parchment` on `--color-obsidian`: ≥ 4.5:1 ✓
  - `--color-gold` on `--color-obsidian`: ≥ 4.5:1 ✓ (verify — `#d4af37` on `#0b0912` ≈ 8.1:1)
  - `--color-teal` on `--color-obsidian`: ≥ 4.5:1 ✓ (verify — `#5eead4` on `#0b0912` ≈ 10.2:1)
  - `--color-mist` on `--color-obsidian`: borderline — use only for non-critical decorative text; bump to `--color-parchment` for required-readable labels.
