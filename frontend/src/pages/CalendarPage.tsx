import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Note } from '../lib/api'
import { EASE_EDITORIAL } from '../lib/motion'
import { typeDetails, typeIcon } from '../lib/notebook'
import { useNotes } from '../lib/queries'
import { cn } from '../lib/utils'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Skeleton } from '../components/ui/skeleton'

function monthBounds(year: number, month: number): { from: string; to: string } {
  const pad = (value: number) => String(value).padStart(2, '0')
  return {
    from: `${year}-${pad(month + 1)}-01`,
    to: `${year}-${pad(month + 1)}-${pad(new Date(year, month + 1, 0).getDate())}`,
  }
}

function dayKey(value: string): string {
  return value.slice(0, 10)
}

export function CalendarPage() {
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const bounds = useMemo(() => monthBounds(year, month), [year, month])
  const notes = useNotes({
    dateFrom: bounds.from,
    dateTo: bounds.to,
    dateField: 'updated_at',
    sort: 'updated',
    perPage: 50,
  })

  const grouped = useMemo(() => {
    const map = new Map<string, Note[]>()
    for (const note of notes.data?.data ?? []) {
      const key = dayKey(note.updated_at)
      map.set(key, [...(map.get(key) ?? []), note])
    }
    return map
  }, [notes.data])

  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: Array<number | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ]
  const label = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(
    new Date(year, month, 1),
  )

  function shift(delta: number) {
    const next = new Date(year, month + delta, 1)
    setYear(next.getFullYear())
    setMonth(next.getMonth())
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.11em] text-muted-foreground">
            <CalendarDays className="size-3.5 text-primary" /> Productivity
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.03em] text-foreground">
            Calendar
          </h1>
          <p className="text-sm text-muted-foreground">
            See when your notes were last updated. Dates are based on modification time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Previous month" onClick={() => shift(-1)}>
            <ChevronLeft className="size-4" />
          </Button>
          <span className="min-w-36 text-center text-sm font-semibold text-foreground">{label}</span>
          <Button variant="outline" size="icon" aria-label="Next month" onClick={() => shift(1)}>
            <ChevronRight className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setYear(today.getFullYear())
              setMonth(today.getMonth())
            }}
          >
            Today
          </Button>
          <Button asChild size="sm">
            <Link to="/notes/new">
              <Plus className="size-4" /> New Note
            </Link>
          </Button>
        </div>
      </div>

      {notes.isPending ? (
        <div className="grid grid-cols-7 gap-2" aria-label="Loading calendar">
          {Array.from({ length: 35 }, (_, index) => (
            <Skeleton key={index} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="paper-sheet overflow-hidden rounded-2xl border border-border/75">
          <div className="grid grid-cols-7 border-b border-border/70 bg-surface-soft/50">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div
                key={day}
                className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((day, index) => {
              if (day === null) return <div key={`blank-${index}`} className="min-h-24 border-b border-r border-border/50" />
              const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              const dayNotes = grouped.get(key) ?? []
              const isToday =
                day === today.getDate() && month === today.getMonth() && year === today.getFullYear()
              return (
                <div
                  key={key}
                  className={cn(
                    'min-h-24 border-b border-r border-border/50 p-1.5 last:border-r-0',
                    isToday && 'bg-primary/5',
                  )}
                >
                  <div className="mb-1 flex items-center justify-between px-1">
                    <span
                      className={cn(
                        'text-[11px] font-semibold',
                        isToday
                          ? 'flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground'
                          : 'text-muted-foreground',
                      )}
                    >
                      {day}
                    </span>
                    {dayNotes.length > 0 && (
                      <Badge variant="soft" className="px-1.5 py-0 text-[10px]">
                        {dayNotes.length}
                      </Badge>
                    )}
                  </div>
                  <div className="space-y-1">
                    {dayNotes.slice(0, 3).map((note) => {
                      const Icon = typeIcon(note.type)
                      return (
                        <Link
                          key={note.id}
                          to={`/notes/${note.id}`}
                          title={`${note.title} — ${typeDetails(note.type).name}`}
                          className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11px] text-foreground/85 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Icon className="size-3 shrink-0 text-muted-foreground" />
                          <span className="truncate">{note.title}</span>
                        </Link>
                      )
                    })}
                    {dayNotes.length > 3 && (
                      <p className="px-1.5 text-[10px] text-muted-foreground">
                        +{dayNotes.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {notes.data && (notes.data.meta.total ?? 0) > 50 && (
        <p className="text-center text-xs text-muted-foreground">
          Showing the 50 most recently updated notes in {label}. Narrow the month to see older notes.
        </p>
      )}
    </motion.div>
  )
}
