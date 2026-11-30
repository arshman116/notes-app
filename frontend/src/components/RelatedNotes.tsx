import { ArrowUpRight, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { typeDetails, typeIcon } from '../lib/notebook'
import { useRelatedNotes } from '../lib/queries'

export function RelatedNotes({ noteId }: { noteId: number }) {
  const related = useRelatedNotes(noteId)
  const notes = (related.data ?? []).slice(0, 5)

  if (notes.length === 0) return null

  return (
    <section className="rounded-xl border border-border/70 bg-card/70 p-4" aria-labelledby="related-heading">
      <div className="mb-2.5 flex items-center gap-2">
        <Sparkles className="size-4 text-primary" />
        <h2 id="related-heading" className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Related notes
        </h2>
      </div>
      <div className="space-y-1">
        {notes.map((note) => {
          const Icon = typeIcon(note.type)
          return (
            <Link
              key={note.id}
              to={`/notes/${note.id}`}
              className="group flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                data-note-type={note.type}
                className="type-chip flex size-6 shrink-0 items-center justify-center rounded-md"
              >
                <Icon className="size-3.5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 truncate text-foreground/90 group-hover:text-primary">
                {note.title}
              </span>
              <span className="hidden shrink-0 text-[10px] text-muted-foreground sm:inline">
                {typeDetails(note.type).name}
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          )
        })}
      </div>
    </section>
  )
}
