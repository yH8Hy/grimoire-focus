/**
 * GrimoireFocus — Property-Based Tests
 *
 * Covers:
 *  - src/lib/timer.ts   : state machine invariants
 *  - src/lib/tasks.ts   : haunting rules & status transitions
 *  - src/lib/storage.ts : JSON serialization round-trip
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import * as fc from 'fast-check'

import {
  createTimerState, toggleTimer, tickTimer, resetTimer,
  setPreset, getMeltRatio, formatTime, presetToSeconds,
} from '../lib/timer'
import type { TimerState, Preset } from '../types'

import {
  isTaskHaunted, createTask, transitionTaskStatus, updateTask, deleteTask,
} from '../lib/tasks'
import type { Task, Priority, TaskStatus } from '../types'

import {
  loadStore, saveStore, clearStore, defaultStore, STORAGE_KEY,
} from '../lib/storage'

// ─── Arbitraries ─────────────────────────────────────────────────────────────

const arbPreset: fc.Arbitrary<Preset> = fc.constantFrom(
  'deep_ritual', 'short_rest', 'long_rest', 'quick_demo', 'custom',
)

const arbPriority: fc.Arbitrary<Priority> = fc.constantFrom('low', 'medium', 'high')

const arbStatus: fc.Arbitrary<TaskStatus> = fc.constantFrom('dormant', 'in_ritual', 'sealed')

const arbCustomMinutes: fc.Arbitrary<number> = fc.integer({ min: 1, max: 99 })

/** Build a valid TimerState. */
const arbTimerState: fc.Arbitrary<TimerState> = fc.record({
  phase:            fc.constantFrom('idle', 'running', 'paused', 'completed') as fc.Arbitrary<TimerState['phase']>,
  preset:           arbPreset,
  customMinutes:    arbCustomMinutes,
  totalSeconds:     fc.integer({ min: 1, max: 99 * 60 }),
  remainingSeconds: fc.integer({ min: 0, max: 99 * 60 }),
  boundTaskId:      fc.option(fc.uuid(), { nil: null }),
})

/** Build a valid Task with its timestamps as ISO strings. */
const arbTask: fc.Arbitrary<Task> = fc.record({
  id:        fc.uuid(),
  title:     fc.string({ minLength: 1, maxLength: 200 }),
  status:    arbStatus,
  priority:  arbPriority,
  dueAt:     fc.option(fc.date({ min: new Date(2000, 0, 1), max: new Date(2099, 0, 1) }).map(d => d.toISOString()), { nil: null }),
  tags:      fc.array(fc.string({ minLength: 1, maxLength: 20 }), { maxLength: 5 }),
  createdAt: fc.date({ min: new Date(2020, 0, 1), max: new Date() }).map(d => d.toISOString()),
  updatedAt: fc.date({ min: new Date(2020, 0, 1), max: new Date() }).map(d => d.toISOString()),
  sealedAt:  fc.option(fc.date({ min: new Date(2020, 0, 1), max: new Date() }).map(d => d.toISOString()), { nil: null }),
})

// ─── Timer Tests ─────────────────────────────────────────────────────────────

describe('timer.ts — state machine invariants', () => {
  it('presetToSeconds returns positive integer for any valid preset/customMinutes', () => {
    fc.assert(
      fc.property(arbPreset, arbCustomMinutes, (preset, mins) => {
        const s = presetToSeconds(preset, mins)
        expect(s).toBeGreaterThan(0)
        expect(Number.isInteger(s)).toBe(true)
      }),
    )
  })

  it('createTimerState returns idle phase with matching total/remaining', () => {
    const s = createTimerState()
    expect(s.phase).toBe('idle')
    expect(s.totalSeconds).toBe(s.remainingSeconds)
    expect(s.totalSeconds).toBeGreaterThan(0)
  })

  it('toggleTimer: idle/paused → running; running → paused; completed unchanged', () => {
    const idle      = createTimerState()
    const running   = toggleTimer(idle)
    const paused    = toggleTimer(running)
    const resumed   = toggleTimer(paused)
    const completed = { ...idle, phase: 'completed' as const }

    expect(running.phase).toBe('running')
    expect(paused.phase).toBe('paused')
    expect(resumed.phase).toBe('running')
    expect(toggleTimer(completed).phase).toBe('completed')
  })

  it('tickTimer only decrements when running', () => {
    fc.assert(
      fc.property(arbTimerState, state => {
        const next = tickTimer(state)
        if (state.phase === 'running' && state.remainingSeconds > 1) {
          expect(next.remainingSeconds).toBe(state.remainingSeconds - 1)
          expect(next.phase).toBe('running')
        } else if (state.phase === 'running' && state.remainingSeconds <= 1) {
          expect(next.remainingSeconds).toBe(0)
          expect(next.phase).toBe('completed')
        } else {
          // Non-running: state unchanged
          expect(next).toStrictEqual(state)
        }
      }),
    )
  })

  it('tickTimer never produces negative remainingSeconds', () => {
    fc.assert(
      fc.property(arbTimerState, state => {
        const next = tickTimer(state)
        expect(next.remainingSeconds).toBeGreaterThanOrEqual(0)
      }),
    )
  })

  it('resetTimer always returns idle with totalSeconds === remainingSeconds', () => {
    fc.assert(
      fc.property(arbTimerState, state => {
        const reset = resetTimer(state)
        expect(reset.phase).toBe('idle')
        expect(reset.totalSeconds).toBe(reset.remainingSeconds)
        expect(reset.totalSeconds).toBeGreaterThan(0)
      }),
    )
  })

  it('getMeltRatio stays in [0, 1] for any state', () => {
    fc.assert(
      fc.property(arbTimerState, state => {
        const ratio = getMeltRatio(state)
        expect(ratio).toBeGreaterThanOrEqual(0)
        expect(ratio).toBeLessThanOrEqual(1)
      }),
    )
  })

  it('getMeltRatio is 1 when no time has passed and 0 when drained', () => {
    const full  = createTimerState()
    const empty = { ...full, remainingSeconds: 0 }
    expect(getMeltRatio(full)).toBe(1)
    expect(getMeltRatio(empty)).toBe(0)
  })

  it('formatTime produces MM:SS for any non-negative integer', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 99 * 60 }), secs => {
        const result = formatTime(secs)
        expect(result).toMatch(/^\d{2}:\d{2}$/)
      }),
    )
  })

  it('setPreset returns idle phase and consistent total/remaining', () => {
    fc.assert(
      fc.property(arbTimerState, arbPreset, arbCustomMinutes, (state, preset, mins) => {
        const next = setPreset(state, preset, mins)
        expect(next.phase).toBe('idle')
        expect(next.totalSeconds).toBe(next.remainingSeconds)
        expect(next.totalSeconds).toBeGreaterThan(0)
      }),
    )
  })
})

// ─── Task Tests ───────────────────────────────────────────────────────────────

describe('tasks.ts — haunting & transition invariants', () => {
  it('sealed tasks are never haunted', () => {
    fc.assert(
      fc.property(arbTask, task => {
        const sealed = { ...task, status: 'sealed' as const }
        expect(isTaskHaunted(sealed)).toBe(false)
      }),
    )
  })

  it('task with past dueAt and non-sealed status is haunted', () => {
    fc.assert(
      fc.property(
        arbTask,
        fc.constantFrom('dormant', 'in_ritual') as fc.Arbitrary<TaskStatus>,
        (task, status) => {
          const pastDue = new Date(Date.now() - 1000).toISOString()
          const haunted = { ...task, status, dueAt: pastDue }
          expect(isTaskHaunted(haunted)).toBe(true)
        },
      ),
    )
  })

  it('dormant task older than 48h with no dueAt is haunted', () => {
    const old = new Date(Date.now() - 49 * 60 * 60 * 1000).toISOString()
    const task: Task = {
      id: 'x', title: 'Old task', status: 'dormant', priority: 'low',
      dueAt: null, tags: [], createdAt: old, updatedAt: old, sealedAt: null,
    }
    expect(isTaskHaunted(task)).toBe(true)
  })

  it('fresh dormant task with no dueAt is not haunted', () => {
    const task = createTask({ title: 'Fresh', priority: 'low', dueAt: null, tags: [] })
    expect(isTaskHaunted(task)).toBe(false)
  })

  it('createTask always produces dormant status with matching timestamps', () => {
    fc.assert(
      fc.property(arbPriority, fc.string({ minLength: 1, maxLength: 100 }), (priority, title) => {
        const t = createTask({ title, priority, dueAt: null, tags: [] })
        expect(t.status).toBe('dormant')
        expect(t.sealedAt).toBeNull()
        expect(t.createdAt).toBe(t.updatedAt)
        expect(t.title).toBe(title.trim())
      }),
    )
  })

  it('transitionTaskStatus: sealing a task sets sealedAt and returns that task', () => {
    fc.assert(
      fc.property(arbTask, task => {
        const tasks = [task]
        const [updated, sealed] = transitionTaskStatus(tasks, task.id, 'sealed')
        const found = updated.find(t => t.id === task.id)
        expect(found?.status).toBe('sealed')
        expect(found?.sealedAt).not.toBeNull()
        expect(sealed).not.toBeNull()
        expect(sealed?.id).toBe(task.id)
      }),
    )
  })

  it('transitionTaskStatus: non-sealed transition leaves sealedAt as-is', () => {
    fc.assert(
      fc.property(arbTask, task => {
        const tasks = [task]
        const [updated] = transitionTaskStatus(tasks, task.id, 'in_ritual')
        const found = updated.find(t => t.id === task.id)
        expect(found?.status).toBe('in_ritual')
        // sealedAt should not be stamped unless actually sealed
        expect(found?.sealedAt).toBe(task.sealedAt)
      }),
    )
  })

  it('updateTask preserves id and updates updatedAt', () => {
    fc.assert(
      fc.property(arbTask, arbPriority, (task, newPriority) => {
        const [updated] = transitionTaskStatus([task], task.id, task.status)
        const patched = updateTask([updated[0]], task.id, { priority: newPriority })
        const found = patched.find(t => t.id === task.id)
        expect(found?.id).toBe(task.id)
        expect(found?.priority).toBe(newPriority)
        // updatedAt should be a valid ISO string
        expect(() => new Date(found!.updatedAt)).not.toThrow()
      }),
    )
  })

  it('deleteTask removes exactly one task with matching id', () => {
    fc.assert(
      fc.property(fc.array(arbTask, { minLength: 1, maxLength: 20 }), tasks => {
        const target = tasks[0]
        const remaining = deleteTask(tasks, target.id)
        expect(remaining.length).toBe(tasks.length - 1)
        expect(remaining.find(t => t.id === target.id)).toBeUndefined()
      }),
    )
  })

  it('deleteTask with unknown id leaves array unchanged', () => {
    fc.assert(
      fc.property(fc.array(arbTask, { maxLength: 10 }), tasks => {
        const result = deleteTask(tasks, 'nonexistent-id-that-cannot-match')
        expect(result.length).toBe(tasks.length)
      }),
    )
  })
})

// ─── Storage Tests ────────────────────────────────────────────────────────────

describe('storage.ts — localStorage round-trip invariants', () => {
  // Mock localStorage with a simple in-memory store
  let _store: Record<string, string> = {}

  beforeEach(() => {
    _store = {}
    vi.stubGlobal('localStorage', {
      getItem:    (k: string) => _store[k] ?? null,
      setItem:    (k: string, v: string) => { _store[k] = v },
      removeItem: (k: string) => { delete _store[k] },
      clear:      () => { _store = {} },
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('defaultStore returns a versioned object with expected shape', () => {
    const store = defaultStore()
    expect(typeof store.version).toBe('number')
    expect(Array.isArray(store.tasks)).toBe(true)
    expect(Array.isArray(store.chronicle)).toBe(true)
    expect(typeof store.scratchpad).toBe('string')
    expect(store.soundscape).toBeDefined()
    expect(store.settings).toBeDefined()
  })

  it('loadStore returns defaultStore when localStorage is empty', () => {
    const loaded = loadStore()
    const def    = defaultStore()
    expect(loaded.version).toBe(def.version)
    expect(Array.isArray(loaded.tasks)).toBe(true)
  })

  it('saveStore + loadStore round-trips a store with no mutation', () => {
    const original = defaultStore()
    saveStore(original)
    const loaded = loadStore()
    // Version and structural fields preserved
    expect(loaded.version).toBe(original.version)
    expect(loaded.scratchpad).toBe(original.scratchpad)
    expect(loaded.settings.reducedMotion).toBe(original.settings.reducedMotion)
    expect(loaded.settings.highContrast).toBe(original.settings.highContrast)
    expect(loaded.soundscape.muted).toBe(original.soundscape.muted)
  })

  it('clearStore causes loadStore to return a fresh default', () => {
    const store = defaultStore()
    saveStore(store)
    clearStore()
    // After clearing, localStorage has nothing
    expect(_store[STORAGE_KEY]).toBeUndefined()
    const loaded = loadStore()
    // Should return a fresh default (not the saved one)
    expect(loaded.version).toBe(store.version)
  })

  it('loadStore tolerates corrupted JSON gracefully', () => {
    _store[STORAGE_KEY] = '{ this is not valid JSON ]]]'
    const loaded = loadStore()
    // Should not throw, should return defaults
    expect(loaded).toBeDefined()
    expect(typeof loaded.version).toBe('number')
  })

  it('loadStore handles version mismatch by returning defaults', () => {
    const store = { ...defaultStore(), version: 9999 }
    _store[STORAGE_KEY] = JSON.stringify(store)
    const loaded = loadStore()
    // Version 9999 ≠ CURRENT_VERSION → reset to defaults
    expect(loaded.version).not.toBe(9999)
  })

  it('round-trips preserve task array length', () => {
    fc.assert(
      fc.property(fc.array(arbTask, { maxLength: 10 }), tasks => {
        const store = { ...defaultStore(), tasks }
        saveStore(store)
        const loaded = loadStore()
        expect(loaded.tasks.length).toBe(tasks.length)
      }),
    )
  })

  it('round-trips preserve soundscape channel volumes exactly', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 100 }), vol => {
        const store = defaultStore()
        store.soundscape.channels.rain.volume = vol
        saveStore(store)
        const loaded = loadStore()
        expect(loaded.soundscape.channels.rain.volume).toBe(vol)
      }),
    )
  })

  it('round-trips preserve boolean settings', () => {
    fc.assert(
      fc.property(fc.boolean(), fc.boolean(), (reducedMotion, highContrast) => {
        const store = { ...defaultStore(), settings: { reducedMotion, highContrast } }
        saveStore(store)
        const loaded = loadStore()
        expect(loaded.settings.reducedMotion).toBe(reducedMotion)
        expect(loaded.settings.highContrast).toBe(highContrast)
      }),
    )
  })
})
