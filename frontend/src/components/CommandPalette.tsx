import {
  Archive,
  ArrowRight,
  BellRing,
  CalendarDays,
  Clock3,
  FileText,
  Layers3,
  LayoutGrid,
  List as ListIcon,
  LogOut,
  Pin,
  Plus,
  Search,
  Settings2,
  Sparkles,
  SquarePen,
  Star,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { NOTE_TEMPLATES, typeIcon } from '../lib/notebook'
import {
  useCreateDailyNote,
  useNotes,
  usePreferences,
  useUpdatePreferences,
} from '../lib/queries'
import {
  changeViewMode,
  requestQuickDraft,
  requestSearchFocus,
} from '../lib/ui-events'
import { cn } from '../lib/utils'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'
import { Input } from './ui/input'

interface Command {
  id: string
  label: string
  detail?: string
  group: 'Actions' | 'Navigate' | 'Notes'
  icon: ReactNode
  keywords: string
  run: () => void
}

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { logout } = useAuth()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const notes = useNotes({ search: '', tag: '', page: 1, enabled: open })
  const dailyNote = useCreateDailyNote()
  const preferences = usePreferences()
  const updatePreferences = useUpdatePreferences()
  const currentView = preferences.data?.view_mode ?? 'grid'

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus())
    return () => window.cancelAnimationFrame(frame)
  }, [open])

  function go(path: string) {
    onOpenChange(false)
    navigate(path)
  }

  function focusSearch() {
    onOpenChange(false)
    if (location.pathname !== '/') navigate('/')
    requestSearchFocus()
  }

  const commands: Command[] = [
    {
      id: 'new-note',
      label: 'Create a note',
      detail: 'Choose a type or start with a blank editor',
      group: 'Actions',
      icon: <Plus className="size-4" />,
      keywords: 'create new note write type blank',
      run: () => go('/notes/new'),
    },
    {
      id: 'daily-note',
      label: 'Open today’s note',
      detail: 'Create or reopen the journal entry for today',
      group: 'Actions',
      icon: <CalendarDays className="size-4" />,
      keywords: 'daily journal today date note',
      run: () => {
        onOpenChange(false)
        void dailyNote
          .mutateAsync()
          .then((response) => navigate(`/notes/${response.data.id}`))
          .catch(() => undefined)
      },
    },
    {
      id: 'focus-search',
      label: 'Search notes',
      detail: 'Focus the search field',
      group: 'Actions',
      icon: <Search className="size-4" />,
      keywords: 'search find filter',
      run: focusSearch,
    },
    {
      id: 'quick-draft',
      label: 'Open quick draft',
      detail: 'Capture an idea in a compact dialog',
      group: 'Actions',
      icon: <SquarePen className="size-4" />,
      keywords: 'draft quick capture modal new',
      run: () => {
        onOpenChange(false)
        // Wait for the palette to release focus before opening the dialog.
        window.requestAnimationFrame(() => requestQuickDraft())
      },
    },
    {
      id: 'toggle-view',
      label: currentView === 'grid' ? 'Switch to list view' : 'Switch to grid view',
      group: 'Actions',
      icon:
        currentView === 'grid' ? (
          <ListIcon className="size-4" />
        ) : (
          <LayoutGrid className="size-4" />
        ),
      keywords: 'layout grid list view',
      run: () => {
        const next = currentView === 'grid' ? 'list' : 'grid'
        onOpenChange(false)
        changeViewMode(next)
        void updatePreferences.mutate({ view_mode: next })
      },
    },
    {
      id: 'all-notes',
      label: 'Go to all notes',
      group: 'Navigate',
      icon: <FileText className="size-4" />,
      keywords: 'home dashboard notes',
      run: () => go('/'),
    },
    {
      id: 'recent-notes',
      label: 'Recent notes',
      group: 'Navigate',
      icon: <Clock3 className="size-4" />,
      keywords: 'recent latest touched',
      run: () => go('/recent'),
    },
    {
      id: 'favourite-notes',
      label: 'Favourite notes',
      group: 'Navigate',
      icon: <Star className="size-4" />,
      keywords: 'favourites favorites starred',
      run: () => go('/favourites'),
    },
    {
      id: 'pinned-notes',
      label: 'Pinned notes',
      group: 'Navigate',
      icon: <Pin className="size-4" />,
      keywords: 'pinned important',
      run: () => go('/pinned'),
    },
    {
      id: 'reminders',
      label: 'Upcoming reminders',
      group: 'Navigate',
      icon: <BellRing className="size-4" />,
      keywords: 'reminders due alerts',
      run: () => go('/reminders'),
    },
    {
      id: 'archived-notes',
      label: 'Archived notes',
      group: 'Navigate',
      icon: <Archive className="size-4" />,
      keywords: 'archive archived hidden',
      run: () => go('/archived'),
    },
    {
      id: 'note-types',
      label: 'Browse note types',
      group: 'Navigate',
      icon: <Layers3 className="size-4" />,
      keywords: 'types organize categories',
      run: () => go('/types'),
    },
    {
      id: 'calendar',
      label: 'Open calendar',
      group: 'Navigate',
      icon: <CalendarDays className="size-4" />,
      keywords: 'calendar dates month',
      run: () => go('/calendar'),
    },
    {
      id: 'settings',
      label: 'Open settings',
      group: 'Navigate',
      icon: <Settings2 className="size-4" />,
      keywords: 'settings preferences theme accent font',
      run: () => go('/settings'),
    },
    ...NOTE_TEMPLATES.map<Command>((template) => ({
      id: `template-${template.key}`,
      label: `Use ${template.name} template`,
      detail: template.sections.slice(0, 3).join(' · '),
      group: 'Actions',
      icon: <Sparkles className="size-4" />,
      keywords: `template ${template.key} ${template.sections.join(' ')}`,
      run: () => {
        const type = template.key === 'project' ? 'work' : template.key
        go(`/notes/new?type=${type}&template=${template.key}`)
      },
    })),
    {
      id: 'logout',
      label: 'Sign out',
      group: 'Navigate',
      icon: <LogOut className="size-4" />,
      keywords: 'logout sign out exit',
      run: () => {
        onOpenChange(false)
        void logout()
      },
    },
    ...(notes.data?.data ?? []).slice(0, 5).map<Command>((note) => ({
      id: `note-${note.id}`,
      label: note.title,
      detail: note.content_text || 'Empty note',
      group: 'Notes',
      icon: (() => {
        const Icon = typeIcon(note.type)
        return <Icon className="size-4" />
      })(),
      keywords: `${note.title} ${note.content_text ?? ''} ${note.tags.join(' ')}`,
      run: () => go(`/notes/${note.id}`),
    })),
  ]

  const needle = query.trim().toLocaleLowerCase()
  const filtered = needle === ''
    ? commands
    : commands.filter((command) =>
        `${command.label} ${command.detail ?? ''} ${command.keywords}`
          .toLocaleLowerCase()
          .includes(needle),
      )

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  function execute(command: Command | undefined) {
    if (!command) return
    command.run()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <DialogDescription className="sr-only">
          Search for a note or run a workspace action.
        </DialogDescription>

        <div className="flex items-center gap-3 border-b border-border/70 px-4">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="command-query" className="sr-only">
            Search commands
          </label>
          <Input
            id="command-query"
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notes or type a command…"
            className="h-12 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActiveIndex((current) =>
                  filtered.length === 0 ? 0 : (current + 1) % filtered.length,
                )
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActiveIndex((current) =>
                  filtered.length === 0 ? 0 : (current - 1 + filtered.length) % filtered.length,
                )
              } else if (event.key === 'Enter') {
                event.preventDefault()
                execute(filtered[activeIndex])
              }
            }}
          />
          <kbd className="hidden shrink-0 rounded-md border border-border/80 bg-surface-soft px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
            Esc
          </kbd>
        </div>

        <div
          id="command-results"
          className="max-h-[min(24rem,60vh)] overflow-y-auto p-2"
          aria-label="Available commands"
        >
          {filtered.length === 0 ? (
            <p className="px-3 py-10 text-center text-sm text-muted-foreground">
              No commands or notes match “{query}”.
            </p>
          ) : (
            filtered.map((command, index) => (
              <div key={command.id}>
                {index === 0 || filtered[index - 1]?.group !== command.group ? (
                  <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground first:pt-1">
                    {command.group}
                  </p>
                ) : null}
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => execute(command)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    index === activeIndex
                      ? 'bg-accent/80 text-accent-foreground'
                      : 'text-foreground/85',
                  )}
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-card/80 text-muted-foreground">
                    {command.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{command.label}</span>
                    {command.detail && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {command.detail}
                      </span>
                    )}
                  </span>
                  {index === activeIndex && (
                    <ArrowRight
                      className="size-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-border/70 bg-surface-soft/45 px-4 py-2 text-[11px] text-muted-foreground">
          <span>↑↓ to navigate</span>
          <span>↵ to select</span>
          <span>esc to close</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
