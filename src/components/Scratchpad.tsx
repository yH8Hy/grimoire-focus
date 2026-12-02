import { useState, useEffect, useRef, useCallback } from 'react'
import { Eye, Edit3, Download, Upload, FileDown } from 'lucide-react'
import type { Task, RitualRecord } from '../types'
import { serializeGrimoire, deserializeGrimoire } from '../lib/tasks'

interface Props {
  content:        string
  chronicle:      RitualRecord[]
  tasks:          Task[]
  onChange:       (text: string) => void
  onImport:       (tasks: Task[], chronicle: RitualRecord[], scratchpad: string) => void
}

/** Minimal Markdown → HTML (headings, bold, italic, code, lists, blockquote). */
function renderMarkdown(md: string): string {
  return md
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^#{6} (.+)$/gm, '<h6>$1</h6>')
    .replace(/^#{5} (.+)$/gm, '<h5>$1</h5>')
    .replace(/^#{4} (.+)$/gm, '<h4>$1</h4>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    .replace(/^[-*] (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hul])(.+)$/gm, (_, l) => l.trim() ? l : '')
    .replace(/^(.+)$/gm, (l) =>
      /^<[hul]/.test(l) || l === '' ? l : `<p>${l}</p>`,
    )
}

function downloadBlob(content: string, filename: string, type = 'text/plain'): void {
  const blob = new Blob([content], { type })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

export function Scratchpad({ content, chronicle, tasks, onChange, onImport }: Props) {
  const [preview,  setPreview]  = useState(false)
  const [importErr, setImportErr] = useState('')
  const fileRef    = useRef<HTMLInputElement>(null)

  // Debounced onChange (parent already debounces to storage, but keep this snappy)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const handleChange = useCallback((text: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => onChange(text), 300)
  }, [onChange])
  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current) }, [])

  const exportMd = () => {
    downloadBlob(content, `grimoire-${todayISO()}.md`, 'text/markdown')
  }

  const exportBackup = () => {
    const backup = serializeGrimoire(tasks, chronicle, content)
    downloadBlob(JSON.stringify(backup, null, 2), `grimoire-backup-${todayISO()}.json`, 'application/json')
  }

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as unknown
        const backup = deserializeGrimoire(parsed)
        if (!backup) { setImportErr('Invalid backup file — please check the format.'); return }
        if (!confirm('Import will replace your current tasks, chronicle, and scratchpad. Continue?')) return
        setImportErr('')
        onImport(backup.tasks, backup.chronicle, backup.scratchpad)
      } catch {
        setImportErr('Could not parse file — make sure it is a valid JSON backup.')
      }
    }
    reader.readAsText(file)
    // Reset input so same file can be re-imported
    e.target.value = ''
  }

  const html = preview ? renderMarkdown(content) : ''

  return (
    <section aria-label="Grimoire Scratchpad" className="flex flex-col gap-3 h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xs uppercase tracking-widest text-gold flex items-center gap-1.5">
          📜 Grimoire
        </h2>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setPreview(v => !v)}
            className={`flex items-center gap-1 px-2 py-1 text-xs rounded border transition-colors duration-150
                        focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian
                        ${preview
                          ? 'border-teal/60 text-teal bg-teal/10'
                          : 'border-ink-border text-mist hover:text-parchment'}`}
            aria-pressed={preview}
            aria-label={preview ? 'Switch to Write mode' : 'Switch to Preview mode'}
          >
            {preview ? <><Edit3 size={11} /> Write</> : <><Eye size={11} /> Preview</>}
          </button>
          <button
            onClick={exportMd}
            className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-ink-border text-mist hover:text-parchment transition-colors duration-150
                       focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian"
            title="Export .md"
            aria-label="Export as Markdown"
          >
            <Download size={11} /> .md
          </button>
          <button
            onClick={exportBackup}
            className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-ink-border text-mist hover:text-parchment transition-colors duration-150
                       focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian"
            title="Export full backup JSON"
            aria-label="Export backup JSON"
          >
            <FileDown size={11} /> Backup
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-ink-border text-mist hover:text-parchment transition-colors duration-150
                       focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1 focus-visible:ring-offset-obsidian"
            aria-label="Import backup JSON"
          >
            <Upload size={11} /> Import
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
            aria-hidden="true"
          />
        </div>
      </div>

      {importErr && (
        <p role="alert" className="text-crimson text-xs px-2 py-1 border border-crimson/40 bg-crimson/10 rounded">
          {importErr}
        </p>
      )}

      {/* Editor / Preview */}
      {preview ? (
        <div
          className="flex-1 min-h-[200px] p-4 bg-obsidian border border-ink-border rounded-lg overflow-y-auto
                     prose-invert text-parchment text-sm leading-relaxed"
          // Safe: renderMarkdown escapes &, <, > before transforming
          dangerouslySetInnerHTML={{ __html: html || '<p class="text-mist">Nothing written yet…</p>' }}
        />
      ) : (
        <textarea
          value={content}
          onChange={e => { handleChange(e.target.value); onChange(e.target.value) }}
          className="flex-1 min-h-[200px] w-full p-4 bg-obsidian border border-ink-border text-parchment font-mono text-sm
                     rounded-lg resize-none leading-relaxed
                     focus:border-gold focus:outline-none
                     placeholder:text-mist/50"
          placeholder="Write your grimoire here… (Markdown supported)"
          aria-label="Grimoire scratchpad"
          spellCheck
        />
      )}
    </section>
  )
}
