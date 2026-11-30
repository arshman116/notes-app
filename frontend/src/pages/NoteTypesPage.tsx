import { ArrowRight, Layers3 } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { EASE_EDITORIAL } from '../lib/motion'
import { NOTE_TYPES, typeDetails, typeIcon } from '../lib/notebook'
import { useNoteTypes, useNotes } from '../lib/queries'
import { cn } from '../lib/utils'
import { Badge } from '../components/ui/badge'
import { Card, CardContent } from '../components/ui/card'
import { Skeleton } from '../components/ui/skeleton'

export function NoteTypesPage() {
  const serverTypes = useNoteTypes()
  const notes = useNotes({ perPage: 50 })
  const types = serverTypes.data?.length ? serverTypes.data : NOTE_TYPES

  const counts = new Map<string, number>()
  for (const note of notes.data?.data ?? []) {
    counts.set(note.type, (counts.get(note.type) ?? 0) + 1)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
      className="space-y-5"
    >
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.11em] text-muted-foreground">
          <Layers3 className="size-3.5 text-primary" /> Organize
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.03em] text-foreground">
          Note Types
        </h1>
        <p className="text-sm text-muted-foreground">
          Types shape how a note starts. Tags describe what it contains — the two stay separate.
        </p>
      </div>

      {serverTypes.isPending ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 10 }, (_, index) => (
            <Skeleton key={index} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {types.map((type, index) => {
            const Icon = typeIcon(type.key)
            return (
              <motion.div
                key={type.key}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(index * 0.025, 0.2), ease: EASE_EDITORIAL }}
              >
                <Card className="h-full rounded-xl border-border/75 bg-card/85 transition-colors hover:border-primary/35">
                  <CardContent className="flex h-full flex-col gap-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        data-note-type={type.key}
                        className="type-chip flex size-10 items-center justify-center rounded-xl"
                      >
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <Badge variant="outline" className="text-[11px]">
                        {counts.get(type.key) ?? 0}
                      </Badge>
                    </div>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-semibold text-foreground">{type.name}</p>
                      <p className={cn('text-xs leading-relaxed text-muted-foreground')}>
                        {type.description}
                      </p>
                    </div>
                    <Link
                      to={`/types/${type.key}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                    >
                      View {typeDetails(type.key).name} notes
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>
            )
          })}
        </div>
      )}
    </motion.div>
  )
}
