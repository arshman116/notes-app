import { ArrowRight, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { NoteTypeKey } from '../lib/api'
import { EASE_EDITORIAL } from '../lib/motion'
import { NOTE_TEMPLATES, NOTE_TYPES, typeDetails, typeIcon } from '../lib/notebook'
import { useNoteTypes, useTemplates } from '../lib/queries'
import { cn } from '../lib/utils'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import { Card, CardContent } from './ui/card'

interface NoteTypePickerProps {
  onSelect: (type: NoteTypeKey, template?: string) => void
}

const TEMPLATE_TYPE: Record<string, NoteTypeKey> = {
  study: 'study',
  meeting: 'meeting',
  journal: 'journal',
  project: 'work',
  research: 'research',
}

export function NoteTypePicker({ onSelect }: NoteTypePickerProps) {
  const [selected, setSelected] = useState<NoteTypeKey>('general')
  const serverTypes = useNoteTypes()
  const serverTemplates = useTemplates()
  const types = serverTypes.data?.length ? serverTypes.data : NOTE_TYPES
  const templates = serverTemplates.data?.length ? serverTemplates.data : NOTE_TEMPLATES

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
      className="mx-auto max-w-5xl space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.11em] text-muted-foreground">
              New Note
            </span>
            <Badge variant="soft">Choose a starting point</Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-[-0.035em] text-foreground sm:text-[2rem]">
            What are you writing?
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            Pick a note type to shape the editor, or begin from a ready-made structure. You can
            change the type later.
          </p>
        </div>
        <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
          <Link to="/">Back to notes</Link>
        </Button>
      </div>

      <section aria-labelledby="note-type-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="note-type-heading" className="text-sm font-semibold text-foreground">
            Note Types
          </h2>
          <span className="text-[11px] text-muted-foreground">10 focused starting points</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {types.map((type, index) => {
            const Icon = typeIcon(type.key)
            const active = selected === type.key
            return (
              <motion.button
                key={type.key}
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(index * 0.025, 0.2), ease: EASE_EDITORIAL }}
                onClick={() => setSelected(type.key)}
                aria-pressed={active}
                className={cn(
                  'paper-sheet group flex items-start gap-3 rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'border-primary/45 ring-2 ring-primary/15'
                    : 'border-border/75 hover:-translate-y-0.5 hover:border-primary/30',
                )}
              >
                <span
                  data-note-type={type.key}
                  className="type-chip flex size-10 shrink-0 items-center justify-center rounded-xl"
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="block text-sm font-semibold text-foreground">{type.name}</span>
                  <span className="block text-xs leading-relaxed text-muted-foreground">
                    {type.description}
                  </span>
                </span>
              </motion.button>
            )
          })}
        </div>
      </section>

      <section aria-labelledby="template-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 id="template-heading" className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Sparkles className="size-4 text-primary" />
            Structured templates
          </h2>
          <span className="text-[11px] text-muted-foreground">Optional — content stays editable</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {templates.map((template) => (
            <Card
              key={template.key}
              className="rounded-xl border-border/75 bg-card/80 transition-colors hover:border-primary/35"
            >
              <CardContent className="space-y-3 p-4">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">{template.name}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {template.description}
                  </p>
                </div>
                <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground/85">
                  {template.sections.join(' · ')}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="soft"
                  className="w-full justify-between"
                  onClick={() => onSelect(TEMPLATE_TYPE[template.key] ?? selected, template.key)}
                >
                  Use {template.name} template
                  <ArrowRight className="size-3.5" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <div className="sticky bottom-3 z-10 flex justify-center">
        <Button
          size="lg"
          className="rounded-xl px-6 shadow-[0_10px_26px_-8px_rgba(32,72,48,0.5)]"
          onClick={() => onSelect(selected)}
        >
          Continue with {typeDetails(selected).name}
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </motion.div>
  )
}
