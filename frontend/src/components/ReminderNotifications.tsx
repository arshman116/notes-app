import { BellRing, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Note } from '../lib/api'
import { useNotes, usePreferences } from '../lib/queries'

const NOTIFIED_KEY = 'noted:notified-reminders'

function alreadyNotified(id: number): boolean {
  try {
    const raw = window.localStorage.getItem(NOTIFIED_KEY)
    const ids: number[] = raw ? JSON.parse(raw) as number[] : []
    return ids.includes(id)
  } catch {
    return false
  }
}

function markNotified(id: number): void {
  try {
    const raw = window.localStorage.getItem(NOTIFIED_KEY)
    const ids: number[] = raw ? JSON.parse(raw) as number[] : []
    if (!ids.includes(id)) window.localStorage.setItem(NOTIFIED_KEY, JSON.stringify([...ids, id]))
  } catch {
    // Storage can be unavailable; the in-app badge is still shown.
  }
}

export function ReminderNotifications() {
  const preferences = usePreferences()
  const reminders = useNotes({ reminder: 'upcoming', perPage: 50 })
  const [due, setDue] = useState<Note[]>([])
  const [dismissed, setDismissed] = useState<number[]>([])

  useEffect(() => {
    function check() {
      const now = Date.now()
      const matches = (reminders.data?.data ?? []).filter((note) => {
        if (!note.reminder_at) return false
        return new Date(note.reminder_at).getTime() <= now && !dismissed.includes(note.id)
      })
      setDue(matches)

      for (const note of matches) {
        if (alreadyNotified(note.id)) continue
        markNotified(note.id)
        if (
          preferences.data?.reminders_enabled &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          new Notification('Noted reminder', { body: note.title })
        }
      }
    }

    check()
    const timer = window.setInterval(check, 60_000)
    return () => window.clearInterval(timer)
  }, [reminders.data, preferences.data, dismissed])

  if (due.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[min(22rem,calc(100vw-2rem))] space-y-2" aria-live="polite">
      {due.slice(0, 3).map((note) => (
        <div
          key={note.id}
          role="status"
          className="glass-panel flex items-start gap-3 rounded-xl border border-primary/25 p-3.5"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <BellRing className="size-4" />
          </span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-sm font-semibold text-foreground">Reminder due</p>
            <Link
              to={`/notes/${note.id}`}
              className="block truncate text-xs text-muted-foreground hover:text-primary hover:underline"
            >
              {note.title}
            </Link>
          </div>
          <button
            type="button"
            aria-label={`Dismiss reminder for ${note.title}`}
            onClick={() => setDismissed((current) => [...current, note.id])}
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-soft hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
