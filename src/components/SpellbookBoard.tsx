import { useState, useCallback } from 'react'
import { Plus, ChevronRight, ChevronLeft, Trash2, Edit2, Flame, BookOpen, X } from 'lucide-react'
import type { Task, TaskStatus, Priority, RitualRecord, TimerState } from '../types'
import { isTaskHaunted, createTask, updateTask, deleteTask, transitionTaskStatus } from '../lib/tasks'
import { bindTask } from '../lib/timer'

interface Props {
  tasks:         Task[]
  chronicle:     RitualRecord[]
  timerState:    TimerState
  onTasksChange: (tasks: Task[]) => void
  onSeal:        (task: Task) => void
  onTimerChange: (s: TimerState) => void
}

const COLUMNS: { status: TaskStatus; label: string; icon: string }[] = [
  { status: 'dormant',   label: 'Dormant',   icon: '🌑' },
  { status: 'in_ritual', label: 'In Ritual', icon: '🔮' },
  { status: 'sealed',    label: 'Sealed',    icon: '✦'  },
]

const PRIORITY_STYLES: Record<Priority, string> = {
  low:    'border-teal    text-teal',
  medium: 'border-ember   text-ember',
  high:   'border-crimson text-crimson bg-crimson/10',
}

interface TaskFormState {
  title:    string
  priority: Priority
  dueAt:    string
  tags:     string
}

function emptyForm(): TaskFormState {
  return { title: '', priority: 'medium', dueAt: '', tags: '' }
}

export function SpellbookBoard({
  tasks, chronicle, timerState, onTasksChange, onSeal, onTimerChange,
}: Props) {
  const now = new Date()
  const [addingTo, setAddingTo]       = useState<TaskStatus | null>(null)
  const [form, setForm]               = useState<TaskFormState>(emptyForm())
  const [formError, setFormError]     = useState('')
  const [editingId, setEditingId]     = useState<string | null>(null)
  const [showChronicle, setShowChronicle] = useState(false)
  const [sealingId, setSealingId]     = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const handleAddOrEdit = useCallback(() => {
    if (!form.title.trim()) { setFormError('Title is required'); return }
    setFormError('')
    const tags = form.tags.split(',').map(t => t.trim()).filter(Boolean)
    const dueAt = form.dueAt || null

    if (editingId) {
      onTasksChange(updateTask(tasks, editingId, {
        title: form.title.trim(),
        priority: form.priority,
        dueAt,
        tags,
      }))
      setEditingId(null)
    } else {
      const t = createTask({ title: form.title.trim(), priority: form.priority, dueAt, tags })
      // Place it in the target column
      const placed = addingTo !== 'dormant' ? { ...t, status: addingTo! } : t
      onTasksChange([...tasks, placed])
    }
    setAddingTo(null)
    setForm(emptyForm())
  }, [form, editingId, tasks, addingTo, onTasksChange])

  const startEdit = (task: Task) => {
    setEditingId(task.id)
    setForm({
      title:    task.title,
      priority: task.priority,
      dueAt:    task.dueAt?.slice(0, 16) ?? '',
      tags:     task.tags.join(', '),
    })
    setAddingTo(task.status)
  }

  const moveTask = (task: Task, dir: 1 | -1) => {
    const idx    = COLUMNS.findIndex(c => c.status === task.status)
    const target = COLUMNS[idx + dir]?.status
    if (!target) return
    if (target === 'sealed') {
      setSealingId(task.id)
      setTimeout(() => {
        const [updated, sealed] = transitionTaskStatus(tasks, task.id, 'sealed')
        if (sealed) onSeal(sealed)
        onTasksChange(updated.filter(t => t.id !== task.id))
        setSealingId(null)
      }, 420)
    } else {
      const [updated] = transitionTaskStatus(tasks, task.id, target)
      onTasksChange(updated)
    }
  }

  const handleBind = (task: Task) => {
    // Move dormant to in_ritual
    let updated = tasks
    if (task.status === 'dormant') {
      const [moved] = transitionTaskStatus(tasks, task.id, 'in_ritual')
      updated = moved
      onTasksChange(updated)
    }
    onTimerChange(bindTask(timerState, task.id))
  }

  const handleDelete = (id: string) => {
    if (confirmDelete === id) {
      onTasksChange(deleteTask(tasks, id))
      setConfirmDelete(null)
    } else {
      setConfirmDelete(id)
      setTimeout(() => setConfirmDelete(null), 3000)
    }
  }

  const closeForm = () => {
    setAddingTo(null); setEditingId(null); setForm(emptyForm()); setFormError('')
  }

  return (
    <section aria-label="Spellbook Task Board" className="flex flex-col gap-3 h-full">
      {/* Column headers row */}
      <div className="grid grid-cols-3 gap-2">
        {COLUMNS.map(col => {
          const colTasks = tasks.filter(t => t.status === col.status)
          return (
            <div key={col.status} className="flex flex-col gap-2">
              {/* Column header */}
              <div className="flex items-center justify-between px-2 py-1.5 bg-plum border border-ink-border rounded-lg">
                <span className="font-display text-xs uppercase tracking-wider text-gold">
                  {col.icon} {col.label}
                </span>
                <span className="text-xs text-mist bg-obsidian px-1.5 py-0.5 rounded-full">
                  {colTasks.length}
                </span>
              </div>

              {/* Task cards */}
              <div className="flex flex-col gap-2 min-h-[80px]">
                {colTasks.map(task => {
                  const haunted = isTaskHaunted(task, now)
                  const isSealing = sealingId === task.id
                  const isBound = timerState.boundTaskId === task.id
                  return (
                    <div
                      key={task.id}
                      className={`relative p-3 rounded-lg border transition-all duration-300
                        ${isSealing ? 'animate-gold-burst opacity-0 pointer-events-none' : ''}
                        ${haunted
                          ? 'border-teal/60 bg-teal/5 ' + (task.status !== 'sealed' ? 'animate-haunted-pulse' : '')
                          : 'border-ink-border bg-plum'}
                        ${isBound ? 'ring-1 ring-gold/60' : ''}`}
                      style={{ boxShadow: haunted ? undefined : '0 2px 8px rgba(0,0,0,0.4)' }}
                    >
                      {/* Haunted badge */}
                      {haunted && (
                        <span
                          role="status"
                          aria-label="Haunted task"
                          className="absolute -top-1.5 -right-1.5 text-sm"
                        >👻</span>
                      )}

                      {/* Title */}
                      <p className="text-parchment text-sm font-medium leading-snug mb-2 pr-4">
                        {task.title}
                      </p>

                      {/* Meta row */}
                      <div className="flex flex-wrap gap-1 mb-2">
                        <span className={`px-1.5 py-0.5 text-xs border rounded-full font-mono ${PRIORITY_STYLES[task.priority]}`}>
                          {task.priority}
                        </span>
                        {task.dueAt && (
                          <span className={`text-xs px-1.5 py-0.5 rounded-full border ${
                            new Date(task.dueAt) < now && task.status !== 'sealed'
                              ? 'border-crimson/60 text-crimson'
                              : 'border-ink-border text-mist'}`}>
                            {new Date(task.dueAt).toLocaleDateString()}
                          </span>
                        )}
                        {task.tags.map(tag => (
                          <span key={tag} className="text-xs px-1.5 py-0.5 border border-ink-border text-mist rounded-full font-mono">
                            #{tag}
                          </span>
                        ))}
                      </div>

                      {/* Bind to Altar */}
                      {haunted && task.status !== 'sealed' && (
                        <button
                          onClick={() => handleBind(task)}
                          className="w-full mb-2 flex items-center justify-center gap-1 px-2 py-1 bg-teal/10 border border-teal/60 text-teal text-xs rounded
                                     hover:bg-teal/20 transition-colors duration-150
                                     focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian"
                        >
                          <Flame size={12} /> Bind to Altar
                        </button>
                      )}

                      {/* Actions */}
                      {task.status !== 'sealed' && (
                        <div className="flex gap-1">
                          {task.status !== 'dormant' && (
                            <button
                              onClick={() => moveTask(task, -1)}
                              title="Move back"
                              className="p-1 text-mist hover:text-parchment rounded transition-colors focus-visible:ring-1 focus-visible:ring-gold"
                              aria-label="Move task back"
                            >
                              <ChevronLeft size={14} />
                            </button>
                          )}
                          <button
                            onClick={() => moveTask(task, 1)}
                            title={task.status === 'in_ritual' ? 'Seal task' : 'Move forward'}
                            className={`p-1 rounded transition-colors focus-visible:ring-1 focus-visible:ring-gold
                              ${task.status === 'in_ritual' ? 'text-gold hover:text-gold/80' : 'text-mist hover:text-parchment'}`}
                            aria-label={task.status === 'in_ritual' ? 'Seal this spell' : 'Move task forward'}
                          >
                            <ChevronRight size={14} />
                          </button>
                          <button
                            onClick={() => startEdit(task)}
                            className="p-1 text-mist hover:text-parchment rounded transition-colors focus-visible:ring-1 focus-visible:ring-gold"
                            aria-label="Edit task"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(task.id)}
                            className={`p-1 rounded transition-colors focus-visible:ring-1 focus-visible:ring-crimson
                              ${confirmDelete === task.id ? 'text-crimson' : 'text-mist hover:text-crimson'}`}
                            aria-label={confirmDelete === task.id ? 'Confirm delete' : 'Delete task'}
                            title={confirmDelete === task.id ? 'Click again to confirm' : 'Delete'}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Add button */}
              {col.status !== 'sealed' && (
                <button
                  onClick={() => { setAddingTo(col.status); setEditingId(null); setForm(emptyForm()) }}
                  className="flex items-center justify-center gap-1 px-2 py-1.5 border border-dashed border-ink-border text-mist text-xs rounded-lg
                             hover:border-gold/40 hover:text-parchment transition-colors duration-150
                             focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian"
                  aria-label={`Add spell to ${col.label}`}
                >
                  <Plus size={12} /> Add Spell
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* Task form modal */}
      {(addingTo !== null) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit spell' : 'Cast new spell'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-obsidian/80 backdrop-blur-sm"
          onClick={e => { if (e.target === e.currentTarget) closeForm() }}
        >
          <div className="w-full max-w-sm bg-plum border border-ink-border rounded-xl p-5 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-gold text-lg uppercase tracking-wide">
                {editingId ? 'Edit Spell' : 'Cast New Spell'}
              </h2>
              <button onClick={closeForm} className="text-mist hover:text-parchment p-1" aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div>
                <label className="text-xs text-mist mb-1 block">Incantation (title) *</label>
                <input
                  autoFocus
                  type="text"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && handleAddOrEdit()}
                  className="w-full px-3 py-2 bg-obsidian border border-ink-border text-parchment rounded text-sm
                             focus:border-gold focus:outline-none"
                  placeholder="Describe the ritual…"
                  maxLength={200}
                />
                {formError && <p className="text-crimson text-xs mt-1">{formError}</p>}
              </div>

              <div>
                <label className="text-xs text-mist mb-1 block">Priority Rune</label>
                <div className="flex gap-2">
                  {(['low', 'medium', 'high'] as Priority[]).map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, priority: p }))}
                      className={`flex-1 py-1.5 text-xs border rounded-full capitalize transition-colors
                        focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian
                        ${form.priority === p ? PRIORITY_STYLES[p] : 'border-ink-border text-mist hover:border-gold/40'}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-mist mb-1 block">Due Date (optional)</label>
                <input
                  type="datetime-local"
                  value={form.dueAt}
                  onChange={e => setForm(f => ({ ...f, dueAt: e.target.value }))}
                  className="w-full px-3 py-2 bg-obsidian border border-ink-border text-parchment rounded text-sm
                             focus:border-gold focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-mist mb-1 block">Sigils / Tags (comma-separated)</label>
                <input
                  type="text"
                  value={form.tags}
                  onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
                  className="w-full px-3 py-2 bg-obsidian border border-ink-border text-parchment rounded text-sm
                             focus:border-gold focus:outline-none"
                  placeholder="work, urgent, cursed-code"
                />
              </div>

              <button
                onClick={handleAddOrEdit}
                className="w-full py-2 bg-gold text-obsidian font-semibold rounded
                           hover:brightness-110 active:scale-95 transition-all duration-150
                           focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian"
              >
                {editingId ? '✦ Update Spell' : '✦ Cast Spell'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chronicle drawer */}
      <div className="mt-auto">
        <button
          onClick={() => setShowChronicle(v => !v)}
          className="w-full flex items-center justify-between px-3 py-2 border border-ink-border rounded-lg
                     text-mist hover:text-parchment hover:border-gold/40 transition-colors duration-150
                     focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian"
          aria-expanded={showChronicle}
        >
          <span className="flex items-center gap-2 font-display text-xs uppercase tracking-wide">
            <BookOpen size={14} /> Chronicle of Completed Rituals
          </span>
          <span className="bg-gold/20 text-gold text-xs px-2 py-0.5 rounded-full">{chronicle.length}</span>
        </button>

        {showChronicle && (
          <div className="mt-2 max-h-48 overflow-y-auto flex flex-col gap-1.5 animate-fade-in">
            {chronicle.length === 0 && (
              <p className="text-mist text-xs text-center py-4">No rituals sealed yet…</p>
            )}
            {[...chronicle].reverse().map((rec, i) => (
              <div key={i} className="px-3 py-2 bg-plum border border-ink-border rounded-lg">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-parchment text-xs font-medium truncate">✦ {rec.title}</span>
                  <span className={`text-xs border rounded-full px-1.5 py-0.5 flex-shrink-0 ${PRIORITY_STYLES[rec.priority]}`}>
                    {rec.priority}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-mist text-xs">
                  <span>{new Date(rec.sealedAt).toLocaleDateString()}</span>
                  {rec.presetLabel && <span>· {rec.presetLabel}</span>}
                  {rec.tags.length > 0 && (
                    <span>· {rec.tags.map(t => `#${t}`).join(' ')}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
