import { useState, useEffect, useCallback, useRef } from 'react'
import { Sparkles, RotateCcw, FlaskConical, Contrast, Zap, BookOpen } from 'lucide-react'
import type { Task, RitualRecord, SoundscapeState, AppSettings, TimerState } from './types'
import { CandleAltar }     from './components/CandleAltar'
import { SpellbookBoard }  from './components/SpellbookBoard'
import { SoundscapePanel } from './components/SoundscapePanel'
import { Scratchpad }      from './components/Scratchpad'
import {
  loadStore, saveStore,
  saveTasks, saveChronicle, saveScratchpad, saveSoundscape, saveSettings,
  defaultStore, clearStore,
} from './lib/storage'
import { createTimerState } from './lib/timer'
import { PRESET_LABELS }   from './lib/timer'
import type { Preset }     from './types'

// ─── Helper: build a RitualRecord from a sealed task + timer ─────────────────
function buildRitualRecord(
  task: Task,
  timerState: TimerState,
): RitualRecord {
  const elapsed = timerState.totalSeconds - timerState.remainingSeconds
  return {
    taskId:          task.id,
    title:           task.title,
    priority:        task.priority,
    tags:            task.tags,
    sealedAt:        task.sealedAt ?? new Date().toISOString(),
    presetLabel:     PRESET_LABELS[timerState.preset as Preset],
    durationSeconds: Math.max(0, elapsed),
  }
}

// ─── App ─────────────────────────────────────────────────────────────────────

export function App(): React.ReactElement {
  // ── Hydrate from localStorage ────────────────────────────────────────────
  const [store] = useState(() => loadStore())

  const [tasks,      setTasksState]     = useState<Task[]>(store.tasks)
  const [chronicle,  setChronicleState] = useState<RitualRecord[]>(store.chronicle)
  const [scratchpad, setScratchpadState]= useState<string>(store.scratchpad)
  const [soundscape, setSoundscapeState]= useState<SoundscapeState>(store.soundscape)
  const [settings,   setSettingsState]  = useState<AppSettings>(store.settings)
  const [timerState, setTimerState]     = useState<TimerState>(createTimerState)

  // ── Apply HTML class toggles for theming ─────────────────────────────────
  useEffect(() => {
    document.documentElement.classList.toggle('hc', settings.highContrast)
  }, [settings.highContrast])

  // ── Keyboard shortcuts ───────────────────────────────────────────────────
  // Space is handled in CandleAltar; M is handled in SoundscapePanel.
  // Here we catch M for the case when soundscape hasn't registered its handler.
  // No duplicate: SoundscapePanel uses the same M key but guards against double-fire.

  // ── Persist helpers (write-through) ──────────────────────────────────────
  const setTasks = useCallback((t: Task[]) => {
    setTasksState(t); saveTasks(t)
  }, [])

  const setChronicle = useCallback((c: RitualRecord[]) => {
    setChronicleState(c); saveChronicle(c)
  }, [])

  const setScratchpad = useCallback((s: string) => {
    setScratchpadState(s); saveScratchpad(s)
  }, [])

  const setSoundscape = useCallback((s: SoundscapeState) => {
    setSoundscapeState(s); saveSoundscape(s)
  }, [])

  const setSettings = useCallback((s: AppSettings) => {
    setSettingsState(s); saveSettings(s)
  }, [])

  // ── Timer seals a task via bound task ID ──────────────────────────────────
  const handleTimerChange = useCallback((next: TimerState) => {
    setTimerState(next)
    // Auto-record when bound task completes
    if (next.phase === 'completed' && next.boundTaskId) {
      setTasksState(prev => {
        const task = prev.find(t => t.id === next.boundTaskId)
        if (!task || task.status === 'sealed') return prev
        const now = new Date().toISOString()
        return prev.map(t =>
          t.id === task.id
            ? { ...t, status: 'sealed' as const, updatedAt: now, sealedAt: now }
            : t,
        )
      })
      setTasksState(prev => {
        const task = prev.find(t => t.id === next.boundTaskId)
        if (task) {
          const rec = buildRitualRecord(task, next)
          setChronicleState(c => { const nc = [...c, rec]; saveChronicle(nc); return nc })
          saveTasks(prev)
        }
        return prev
      })
    }
  }, [])

  // ── Handle board sealing a task ───────────────────────────────────────────
  const handleSeal = useCallback((task: Task) => {
    const rec = buildRitualRecord(task, timerState)
    setChronicle([...chronicle, rec])
  }, [chronicle, timerState, setChronicle])

  // ── Header actions ────────────────────────────────────────────────────────
  const handleLoadDemo = useCallback(() => {
    if (!confirm('Load demo grimoire? This will replace your current tasks and scratchpad.')) return
    const demo = defaultStore()
    setTasks(demo.tasks)
    setChronicle(demo.chronicle)
    setScratchpad(demo.scratchpad)
  }, [setTasks, setChronicle, setScratchpad])

  const handleClearAll = useCallback(() => {
    if (!confirm('Clear all data and start fresh? This cannot be undone.')) return
    clearStore()
    setTasksState([])
    setChronicleState([])
    setScratchpadState('')
    setTimerState(createTimerState())
    const freshSettings = { reducedMotion: false, highContrast: false }
    setSettingsState(freshSettings)
    saveStore({ ...defaultStore(), tasks: [], chronicle: [], scratchpad: '', settings: freshSettings })
  }, [])

  const toggleReducedMotion = useCallback(() => {
    setSettings({ ...settings, reducedMotion: !settings.reducedMotion })
  }, [settings, setSettings])

  const toggleHighContrast = useCallback(() => {
    setSettings({ ...settings, highContrast: !settings.highContrast })
  }, [settings, setSettings])

  // ── Derived: task bound to the altar ─────────────────────────────────────
  const boundTask = timerState.boundTaskId
    ? (tasks.find(t => t.id === timerState.boundTaskId) ?? null)
    : null

  // ── Persist soundscape & settings on change ───────────────────────────────
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    // Already persisted individually in setters above
  }, [])

  // ── Import handler (from Scratchpad) ─────────────────────────────────────
  const handleImport = useCallback((
    importedTasks: Task[],
    importedChronicle: RitualRecord[],
    importedScratchpad: string,
  ) => {
    setTasks(importedTasks)
    setChronicle(importedChronicle)
    setScratchpad(importedScratchpad)
  }, [setTasks, setChronicle, setScratchpad])

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-obsidian text-parchment">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <header className="border-b border-ink-border bg-plum/60 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4 flex-wrap">
          {/* Logo */}
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-gold text-xl" aria-hidden="true">🕯️</span>
            <h1 className="font-display text-gold text-lg tracking-[0.12em] uppercase truncate">
              GrimoireFocus
            </h1>
            <span className="hidden sm:inline text-mist text-xs mt-0.5 font-mono">
              Kiroween 2026
            </span>
          </div>

          {/* Controls */}
          <nav aria-label="App controls" className="flex items-center gap-1 flex-wrap">
            {/* Reduced Motion */}
            <button
              onClick={toggleReducedMotion}
              aria-pressed={settings.reducedMotion}
              title="Toggle Reduced Motion"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded border transition-colors duration-150
                          focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian
                          ${settings.reducedMotion
                            ? 'border-ember/60 text-ember bg-ember/10'
                            : 'border-ink-border text-mist hover:text-parchment hover:border-gold/40'}`}
            >
              <Zap size={12} />
              <span className="hidden sm:inline">
                {settings.reducedMotion ? 'Motion Off' : 'Motion On'}
              </span>
            </button>

            {/* High Contrast */}
            <button
              onClick={toggleHighContrast}
              aria-pressed={settings.highContrast}
              title="Toggle High Contrast"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded border transition-colors duration-150
                          focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian
                          ${settings.highContrast
                            ? 'border-teal/60 text-teal bg-teal/10'
                            : 'border-ink-border text-mist hover:text-parchment hover:border-gold/40'}`}
            >
              <Contrast size={12} />
              <span className="hidden sm:inline">
                {settings.highContrast ? 'HC On' : 'HC Off'}
              </span>
            </button>

            {/* Load Demo */}
            <button
              onClick={handleLoadDemo}
              title="Load demo grimoire"
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded border border-ink-border text-mist
                         hover:text-parchment hover:border-gold/40 transition-colors duration-150
                         focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian"
            >
              <FlaskConical size={12} />
              <span className="hidden sm:inline">Demo</span>
            </button>

            {/* Clear All */}
            <button
              onClick={handleClearAll}
              title="Clear all data"
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded border border-ink-border text-mist
                         hover:text-crimson hover:border-crimson/60 transition-colors duration-150
                         focus-visible:ring-2 focus-visible:ring-crimson focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian"
            >
              <RotateCcw size={12} />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </nav>
        </div>
      </header>

      {/* ── Keyboard shortcut hint ───────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 pt-1 pb-0 flex gap-4">
        <span className="text-mist/50 text-xs font-mono">
          <kbd className="px-1 py-0.5 bg-plum border border-ink-border rounded text-xs">Space</kbd> play/pause
          {' · '}
          <kbd className="px-1 py-0.5 bg-plum border border-ink-border rounded text-xs">M</kbd> mute
        </span>
      </div>

      {/* ── Main layout ─────────────────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto px-4 py-4 md:px-8 md:py-6">
        {/*
          Mobile:  stacked single column
          md:      altar left, board+scratchpad right (2 col)
          xl:      altar | board | grimoire+soundscape (3 col)
        */}
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] xl:grid-cols-[260px_1fr_320px] gap-6 xl:gap-8 items-start">

          {/* ── Column 1: Altar + Soundscape ──────────────────────────── */}
          <aside className="flex flex-col gap-6">
            <div className="bg-plum border border-ink-border rounded-lg p-4 md:p-5 shadow-card">
              <CandleAltar
                reducedMotion={settings.reducedMotion}
                boundTask={boundTask}
                timerState={timerState}
                onTimerChange={handleTimerChange}
              />
            </div>
            <div className="bg-plum border border-ink-border rounded-lg p-4 md:p-5 shadow-card">
              <SoundscapePanel
                state={soundscape}
                onChange={setSoundscape}
              />
            </div>
          </aside>

          {/* ── Column 2: Spellbook Board ──────────────────────────────── */}
          <div className="bg-plum border border-ink-border rounded-lg p-4 md:p-5 shadow-card min-h-[400px]">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen size={16} className="text-gold" aria-hidden="true" />
              <h2 className="font-display text-gold text-sm uppercase tracking-widest">
                Spellbook
              </h2>
              <Sparkles size={12} className="text-mist" aria-hidden="true" />
            </div>
            <SpellbookBoard
              tasks={tasks}
              chronicle={chronicle}
              timerState={timerState}
              onTasksChange={setTasks}
              onSeal={handleSeal}
              onTimerChange={handleTimerChange}
            />
          </div>

          {/* ── Column 3: Grimoire Scratchpad ─────────────────────────── */}
          <div className="bg-plum border border-ink-border rounded-lg p-4 md:p-5 shadow-card min-h-[400px]
                          md:col-span-2 xl:col-span-1">
            <Scratchpad
              content={scratchpad}
              chronicle={chronicle}
              tasks={tasks}
              onChange={setScratchpad}
              onImport={handleImport}
            />
          </div>
        </div>
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-ink-border mt-8 py-4 text-center text-mist text-xs font-mono">
        GrimoireFocus · Kiroween 2026 · MIT License · Built with Kiro CLI
      </footer>
    </div>
  )
}
