import type { Task, TaskStatus, Priority, RitualRecord, GrimoireBackup } from '../types'

// ─── Haunting logic ───────────────────────────────────────────────────────────

const HAUNTED_DORMANT_AGE_MS = 48 * 60 * 60 * 1000

export function isTaskHaunted(task: Task, now: Date = new Date()): boolean {
  if (task.status === 'sealed') return false
  if (task.dueAt !== null && new Date(task.dueAt) < now) return true
  if (task.status === 'dormant') {
    const age = now.getTime() - new Date(task.updatedAt).getTime()
    if (age > HAUNTED_DORMANT_AGE_MS) return true
  }
  return false
}

// ─── Task CRUD helpers ────────────────────────────────────────────────────────

export function createTask(
  fields: Pick<Task, 'title' | 'priority' | 'dueAt' | 'tags'>,
): Task {
  const now = new Date().toISOString()
  return {
    id:        crypto.randomUUID(),
    title:     fields.title.trim(),
    status:    'dormant',
    priority:  fields.priority,
    dueAt:     fields.dueAt,
    tags:      fields.tags,
    createdAt: now,
    updatedAt: now,
    sealedAt:  null,
  }
}

export function updateTask(
  tasks: Task[],
  id: string,
  patch: Partial<Pick<Task, 'title' | 'priority' | 'dueAt' | 'tags'>>,
): Task[] {
  return tasks.map(t =>
    t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t,
  )
}

export function deleteTask(tasks: Task[], id: string): Task[] {
  return tasks.filter(t => t.id !== id)
}

/** Move a task to a new status column. Returns [updatedTasks, sealedTask | null]. */
export function transitionTaskStatus(
  tasks: Task[],
  id: string,
  targetStatus: TaskStatus,
): [Task[], Task | null] {
  const now = new Date().toISOString()
  let sealed: Task | null = null
  const updated = tasks.map(t => {
    if (t.id !== id) return t
    const next: Task = {
      ...t,
      status:    targetStatus,
      updatedAt: now,
      sealedAt:  targetStatus === 'sealed' ? now : t.sealedAt,
    }
    if (targetStatus === 'sealed') sealed = next
    return next
  })
  return [updated, sealed]
}

// ─── Demo tasks ───────────────────────────────────────────────────────────────

export function getDemoTasks(): Task[] {
  const now = new Date()
  const past = (days: number) =>
    new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString()
  const future = (days: number) =>
    new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString()

  const make = (
    title: string,
    priority: Priority,
    status: TaskStatus,
    tags: string[],
    dueAt: string | null = null,
    createdDaysAgo = 0,
  ): Task => {
    const created = past(createdDaysAgo)
    return {
      id:        crypto.randomUUID(),
      title,
      status,
      priority,
      dueAt,
      tags,
      createdAt: created,
      updatedAt: created,
      sealedAt:  status === 'sealed' ? created : null,
    }
  }

  return [
    make(
      'Transcribe the Forbidden Algorithm into clean TypeScript',
      'high',
      'dormant',
      ['typescript', 'dark-arts'],
      past(2),   // overdue → haunted
      3,
    ),
    make(
      'Write the weekly status report before the spirits notice',
      'medium',
      'dormant',
      ['writing', 'work'],
      past(1),   // overdue → haunted
      5,
    ),
    make(
      'Refactor the cursed spaghetti module that no one dares touch',
      'high',
      'in_ritual',
      ['refactor', 'cursed-code'],
      future(2),
      1,
    ),
    make(
      'Summon a coherent PR description from the abyss',
      'medium',
      'in_ritual',
      ['git', 'writing'],
      future(1),
      0,
    ),
    make(
      'Banish the 3-year-old TODO comment haunting line 247',
      'low',
      'dormant',
      ['cleanup', 'technical-debt'],
      null,
      0,
    ),
    make(
      'Consult the ancient Stack Overflow scrolls for the webpack error',
      'medium',
      'dormant',
      ['debugging', 'webpack'],
      future(3),
      0,
    ),
    make(
      'Seal the quarterly review document with binding sigils',
      'high',
      'sealed',
      ['documentation', 'work'],
      null,
      7,
    ),
    make(
      'Exorcise the memory leak from the dashboard component',
      'high',
      'sealed',
      ['performance', 'react'],
      null,
      14,
    ),
  ]
}

// ─── Serialization ────────────────────────────────────────────────────────────

export function serializeGrimoire(
  tasks: Task[],
  chronicle: RitualRecord[],
  scratchpad: string,
): GrimoireBackup {
  return {
    exportedAt: new Date().toISOString(),
    version:    1,
    tasks,
    chronicle,
    scratchpad,
  }
}

export function deserializeGrimoire(raw: unknown): GrimoireBackup | null {
  try {
    if (typeof raw !== 'object' || raw === null) return null
    const b = raw as Record<string, unknown>
    if (typeof b['version'] !== 'number') return null
    if (!Array.isArray(b['tasks'])) return null
    if (!Array.isArray(b['chronicle'])) return null
    if (typeof b['scratchpad'] !== 'string') return null
    return raw as GrimoireBackup
  } catch {
    return null
  }
}
