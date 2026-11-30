import type { JSONContent } from '@tiptap/core'
import {
  AlertCircle,
  Archive,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileText,
  Hash,
  LayoutGrid,
  List as ListIcon,
  LoaderCircle,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  SlidersHorizontal,
  SquarePen,
  Star,
  X,
  Zap,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { DeleteNoteDialog } from '../components/DeleteNoteDialog'
import { NoteCard } from '../components/NoteCard'
import { ShareDialog } from '../components/ShareDialog'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card, CardContent } from '../components/ui/card'
import { Input } from '../components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select'
import { Skeleton } from '../components/ui/skeleton'
import { friendlyMessage, type Note, type NoteSort } from '../lib/api'
import { useAuth } from '../lib/auth'
import { TRANSITION_FAST } from '../lib/motion'
import { NOTE_TYPES, typeDetails } from '../lib/notebook'
import {
  changeViewMode,
  consumeSearchFocusRequest,
  onSearchFocus,
  onViewModeChange,
  readViewMode,
  requestQuickDraft,
  type ViewMode,
} from '../lib/ui-events'
import { cn, formatRelativeTime } from '../lib/utils'
import {
  useDeleteNote,
  useNotes,
  usePreferences,
  useSaveNote,
  useTags,
  useUpdatePreferences,
} from '../lib/queries'
import { getTagTone } from '../lib/tags'

const ALL_TAGS_VALUE = '__all__'
const ALL_TYPES_VALUE = '__all__'

type WorkspaceMode = 'all' | 'recent' | 'favourites' | 'pinned' | 'archived' | 'reminders'

const MODE_COPY: Record<WorkspaceMode, { title: string; description: string; label: string }> = {
  all: {
    title: '',
    description: 'A new day, a fresh page for your ideas.',
    label: 'Recently modified notes',
  },
  recent: {
    title: 'Recent',
    description: 'The notes you touched most recently, ready to continue.',
    label: 'Recent notes',
  },
  favourites: {
    title: 'Favourites',
    description: 'A short list of the notes you want close at hand.',
    label: 'Favourite notes',
  },
  pinned: {
    title: 'Pinned',
    description: 'Keep important work visible while everything else stays tidy.',
    label: 'Pinned notes',
  },
  archived: {
    title: 'Archived',
    description: 'Notes you have put aside but have not deleted.',
    label: 'Archived notes',
  },
  reminders: {
    title: 'Upcoming reminders',
    description: 'Notes with a reminder scheduled ahead of you.',
    label: 'Notes with reminders',
  },
}

function greetingForHour(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function formattedToday(): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())
}

function captureDocument(body: string): JSONContent {
  if (body === '') return { type: 'doc', content: [{ type: 'paragraph' }] }
  const content = body
    .split(/\n{2,}/u)
    .map((block) => block.trim())
    .filter((block) => block !== '')
    .map<JSONContent>((block) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: block.replace(/\s*\n\s*/gu, ' ') }],
    }))
  return { type: 'doc', content }
}

export function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { type: routeType } = useParams<{ type: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const tag = searchParams.get('tag') ?? ''
  const urlType = searchParams.get('type') ?? ''

  const mode: WorkspaceMode =
    location.pathname === '/recent'
      ? 'recent'
      : location.pathname === '/favourites'
        ? 'favourites'
        : location.pathname === '/pinned'
          ? 'pinned'
          : location.pathname === '/archived'
            ? 'archived'
            : location.pathname === '/reminders'
              ? 'reminders'
              : 'all'

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [sort, setSort] = useState<NoteSort>(mode === 'recent' ? 'updated' : 'updated')
  const [showFilters, setShowFilters] = useState(false)
  const [captureTitle, setCaptureTitle] = useState('')
  const [capture, setCapture] = useState('')
  const [pendingDelete, setPendingDelete] = useState<Note | null>(null)
  const [pendingShare, setPendingShare] = useState<Note | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>(() => readViewMode())
  const searchInputRef = useRef<HTMLInputElement>(null)

  const preferences = usePreferences()
  const updatePreferences = useUpdatePreferences()
  const activeType = routeType ?? urlType
  const query = useMemo(
    () => ({
      search: debouncedSearch,
      tag,
      type: activeType,
      archived: mode === 'archived',
      favourite: mode === 'favourites',
      pinned: mode === 'pinned',
      reminder: mode === 'reminders' ? ('upcoming' as const) : ('' as const),
      dateFrom,
      dateTo,
      dateField: 'updated_at' as const,
      sort,
      page,
    }),
    [debouncedSearch, tag, activeType, mode, dateFrom, dateTo, sort, page],
  )

  const notes = useNotes(query)
  const totalSummary = useNotes({ perPage: 1 })
  const pinnedSummary = useNotes({ pinned: true, perPage: 1 })
  const favouriteSummary = useNotes({ favourite: true, perPage: 1 })
  const tags = useTags()
  const remove = useDeleteNote()
  const quickSave = useSaveNote()

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    setPage(1)
  }, [tag, activeType, mode, dateFrom, dateTo, sort])

  useEffect(() => {
    if (preferences.data?.view_mode) setViewMode(preferences.data.view_mode)
  }, [preferences.data?.view_mode])

  // '/' focuses search; the command palette can request the same focus.
  useEffect(() => {
    const focusSearch = () => {
      consumeSearchFocusRequest()
      searchInputRef.current?.focus()
    }
    const unsubscribe = onSearchFocus(focusSearch)
    if (consumeSearchFocusRequest()) focusSearch()

    function handleShortcut(event: KeyboardEvent) {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      event.preventDefault()
      focusSearch()
    }

    window.addEventListener('keydown', handleShortcut)
    return () => {
      unsubscribe()
      window.removeEventListener('keydown', handleShortcut)
    }
  }, [])

  useEffect(() => onViewModeChange(setViewMode), [])

  const lastPage = notes.data?.meta.last_page
  useEffect(() => {
    if (lastPage !== undefined && lastPage >= 1 && page > lastPage) {
      setPage(lastPage)
    }
  }, [lastPage, page])

  const filtering =
    debouncedSearch !== '' || tag !== '' || activeType !== '' || dateFrom !== '' || dateTo !== ''
  const noteItems = notes.data?.data ?? []
  const totalNotes = notes.data?.meta.total ?? noteItems.length
  const latestNote = !filtering && page === 1 && mode === 'all' ? noteItems[0] : undefined
  const firstName = user?.name?.trim().split(/\s+/u)[0]
  const allTags = tags.data ?? []
  const copy = MODE_COPY[mode]

  function setTagFilter(nextTag: string) {
    const next = new URLSearchParams(searchParams)
    if (nextTag === '' || nextTag === ALL_TAGS_VALUE) next.delete('tag')
    else next.set('tag', nextTag)
    setSearchParams(next, { replace: true })
    setPage(1)
  }

  function setTypeFilter(nextType: string) {
    const next = new URLSearchParams(searchParams)
    if (nextType === '' || nextType === ALL_TYPES_VALUE) next.delete('type')
    else next.set('type', nextType)
    if (location.pathname.startsWith('/types/')) {
      navigate(`/?${next.toString()}`, { replace: true })
    } else {
      setSearchParams(next, { replace: true })
    }
    setPage(1)
  }

  function clearAllFilters() {
    setSearch('')
    setDebouncedSearch('')
    setDateFrom('')
    setDateTo('')
    setSort('updated')
    setTagFilter('')
    setTypeFilter('')
  }

  function setLayout(next: ViewMode) {
    setViewMode(next)
    changeViewMode(next)
    void updatePreferences.mutate({ view_mode: next })
  }

  async function submitCapture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const rawTitle = captureTitle.trim()
    const rawBody = capture.trim()
    if ((rawTitle === '' && rawBody === '') || quickSave.isPending) return

    let title = rawTitle
    let body = rawBody
    if (title === '') {
      const [firstLine = '', ...rest] = rawBody.split(/\r?\n/u)
      title = (firstLine.trim() || 'Quick note').slice(0, 255)
      body = rest.join('\n').trim()
    } else {
      title = title.slice(0, 255)
    }

    try {
      const response = await quickSave.mutateAsync({
        id: undefined,
        payload: {
          title,
          content: captureDocument(body),
          content_text: body,
          tags: [],
          type: 'general',
        },
      })
      setCaptureTitle('')
      setCapture('')
      navigate(`/notes/${response.data.id}`)
    } catch {
      // The inline error below reflects the mutation result.
    }
  }

  const latestActivityNote = totalSummary.data?.data[0]
  const lastActivityLabel = latestActivityNote ? formatRelativeTime(latestActivityNote.updated_at) : 'No activity'

  const statItems = [
    {
      label: 'Total Notes',
      value: totalSummary.data?.meta.total,
      icon: FileText,
      to: '/',
      accent: 'bg-[#E7F3EC] text-[#2D654A]',
      sparkColor: '#397A5B',
      sparkPath: 'M2 18 C10 14, 18 16, 26 10 C34 5, 42 12, 54 4',
    },
    {
      label: 'Pinned Notes',
      value: pinnedSummary.data?.meta.total,
      icon: Pin,
      to: '/pinned',
      accent: 'bg-sky-500/12 text-sky-600 dark:text-sky-300',
      sparkColor: '#6366F1',
      sparkPath: 'M2 16 C12 12, 20 18, 28 11 C36 6, 44 13, 54 7',
    },
    {
      label: 'Favourite Notes',
      value: favouriteSummary.data?.meta.total,
      icon: Star,
      to: '/favourites',
      accent: 'bg-rose-500/12 text-rose-600 dark:text-rose-300',
      sparkColor: '#E11D48',
      sparkPath: 'M2 17 C10 15, 18 9, 28 13 C38 16, 46 8, 54 6',
    },
    {
      label: 'Last Activity',
      value: lastActivityLabel,
      icon: Clock3,
      to: '/recent',
      accent: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
      sparkColor: '#397A5B',
      sparkPath: '',
      isActivity: true,
    },
  ]

  return (
    <div className="space-y-5">
      {/* Split Hero: Misty Mountain Greeting Banner (7 cols) + Botanical Quick Capture Card (5 cols) */}
      <section aria-label="Workspace overview" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Misty Mountain & Forest Greeting Banner */}
        <div className="skeuo-paper relative flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-[#F7F9F6] via-[#EDF4EF] to-[#DCEBE1] p-6 dark:from-[#16231D] dark:via-[#121D18] dark:to-[#0E1713] lg:col-span-7">
          {/* Layered Misty Mountain & Pine Silhouette SVG */}
          <svg
            aria-hidden="true"
            viewBox="0 0 600 220"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-55 dark:opacity-35"
          >
            <defs>
              <linearGradient id="mtn-far" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9BC4AD" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#E7F3EC" stopOpacity="0.05" />
              </linearGradient>
              <linearGradient id="mtn-mid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#5E9A7A" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#397A5B" stopOpacity="0.12" />
              </linearGradient>
              <linearGradient id="mtn-near" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2D654A" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#17231D" stopOpacity="0.3" />
              </linearGradient>
            </defs>
            <path d="M220 220 L340 95 L430 155 L520 70 L600 135 L600 220 Z" fill="url(#mtn-far)" />
            <path d="M270 220 L395 115 L485 165 L565 100 L600 130 L600 220 Z" fill="url(#mtn-mid)" />
            <path d="M0 220 L75 180 L155 205 L290 190 L440 160 L545 130 L600 165 L600 220 Z" fill="url(#mtn-near)" />
          </svg>

          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {(tag || activeType) && (
                <Badge variant="soft" className="font-medium">
                  {tag ? `#${tag}` : typeDetails(activeType).name}
                </Badge>
              )}
              {notes.data && (
                <Badge variant="outline" className="bg-card/85 font-medium">
                  {totalNotes} {totalNotes === 1 ? 'note' : filtering ? 'result' : 'notes'}
                </Badge>
              )}
            </div>

            <div className="space-y-1">
              <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold tracking-[-0.03em] text-foreground sm:text-[1.95rem]">
                {tag
                  ? `#${tag}`
                  : activeType
                    ? `${typeDetails(activeType).name} notes`
                    : copy.title
                      ? copy.title
                      : firstName
                        ? `${greetingForHour()}, ${firstName}!`
                        : 'Your notes'}
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                {tag
                  ? `Showing notes filed under #${tag}.`
                  : activeType
                    ? typeDetails(activeType).description
                    : copy.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
              <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
              <span>{formattedToday()}</span>
              {latestNote && (
                <>
                  <span aria-hidden="true">·</span>
                  <Link
                    to={`/notes/${latestNote.id}`}
                    className="group inline-flex items-center gap-1 text-foreground transition-colors hover:text-primary"
                  >
                    <span className="max-w-44 truncate font-semibold">{latestNote.title}</span>
                    <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2.5">
            <Button
              asChild
              className="skeuo-pill-btn h-9 rounded-full bg-gradient-to-b from-[#23392E] to-[#17231D] px-4 text-white hover:from-[#2D654A] hover:to-[#1F4A35] dark:from-[#45926C] dark:to-[#347254]"
            >
              <Link to="/notes/new">
                <Plus className="size-4" />
                New Note
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-9 rounded-full border-border bg-card/95 px-4 shadow-xs hover:bg-card"
              onClick={requestQuickDraft}
            >
              <Zap className="size-3.5 text-amber-500" />
              Quick Draft
            </Button>
            {(tag || activeType) && (
              <Button variant="ghost" size="sm" className="rounded-full" onClick={clearAllFilters}>
                <X className="size-3.5" />
                Clear filter
              </Button>
            )}
          </div>
        </div>

        {/* Right: Botanical Glassmorphic Quick Capture Card */}
        <div className="glass-panel relative overflow-hidden rounded-3xl border p-5 lg:col-span-5">
          {/* Botanical Leaf Corner Accent */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 90"
            className="pointer-events-none absolute -right-2 -top-2 h-20 w-28 opacity-75"
            fill="none"
          >
            <path d="M115 5 C85 15, 65 35, 55 65 C80 55, 102 35, 115 5 Z" fill="#8BC9A5" fillOpacity="0.45" />
            <path d="M95 2 C72 20, 62 42, 64 72 C80 55, 92 32, 95 2 Z" fill="#397A5B" fillOpacity="0.35" />
            <path d="M120 30 C95 36, 78 50, 72 75 C94 68, 110 52, 120 30 Z" fill="#8BC9A5" fillOpacity="0.35" />
          </svg>

          <form onSubmit={(event) => void submitCapture(event)} className="relative z-10 flex h-full flex-col justify-between gap-2.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <Zap className="size-3.5 text-amber-500" aria-hidden="true" />
                    <label htmlFor="quick-capture" className="text-sm font-semibold text-foreground">
                      Quick Capture
                    </label>
                  </div>
                  <p className="text-[11px] text-muted-foreground">Jot down a thought…</p>
                </div>
                {(captureTitle !== '' || capture !== '') && (
                  <button
                    type="button"
                    aria-label="Clear quick capture"
                    onClick={() => {
                      setCaptureTitle('')
                      setCapture('')
                    }}
                    className="flex size-6 items-center justify-center rounded-full bg-card/80 text-muted-foreground transition-colors hover:bg-surface-soft hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <input
                id="quick-capture-title"
                type="text"
                value={captureTitle}
                maxLength={255}
                placeholder="Title (optional)"
                aria-label="Quick capture title"
                onChange={(event) => setCaptureTitle(event.target.value)}
                className="skeuo-inset w-full rounded-xl border border-border/80 px-3 py-1.5 text-xs font-medium text-foreground outline-none transition-all placeholder:text-muted-foreground/65 focus:border-primary/50 focus:bg-card focus:ring-2 focus:ring-ring/20"
              />

              <textarea
                id="quick-capture"
                value={capture}
                rows={2}
                maxLength={5000}
                placeholder="What's on your mind?"
                onChange={(event) => setCapture(event.target.value)}
                onKeyDown={(event) => {
                  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                className="skeuo-inset w-full resize-none rounded-xl border border-border/80 px-3 py-2 text-sm leading-relaxed text-foreground outline-none transition-all placeholder:text-muted-foreground/65 focus:border-primary/50 focus:bg-card focus:ring-2 focus:ring-ring/20"
              />
            </div>

            {quickSave.isError && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {friendlyMessage(quickSave.error)}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Clock3 className="size-3" />
                Ctrl + Enter to save
              </span>
              <Button
                type="submit"
                size="icon"
                aria-label="Save quick capture"
                title="Save quick capture"
                className="skeuo-pill-btn size-9 rounded-full bg-gradient-to-b from-[#397A5B] to-[#23523B] text-white"
                disabled={(captureTitle.trim() === '' && capture.trim() === '') || quickSave.isPending}
              >
                {quickSave.isPending ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Send className="size-4" />
                )}
              </Button>
            </div>
          </form>
        </div>
      </section>

      {/* 4-Column Bento Statistics Row */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Workspace statistics">
        {statItems.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.label}
              to={item.to}
              className="aurora-bento-card group relative flex items-center justify-between gap-3 overflow-hidden rounded-2xl px-4 py-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/35"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105',
                    item.accent,
                  )}
                >
                  <Icon className="size-4.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-[family-name:var(--font-display)] text-lg font-bold leading-tight tracking-tight text-foreground">
                    {item.value ?? '—'}
                  </p>
                  <p className="truncate text-xs font-medium text-muted-foreground">
                    {item.label}
                  </p>
                </div>
              </div>

              {item.sparkPath ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 56 22"
                  className="hidden h-6 w-14 shrink-0 opacity-75 sm:block"
                  fill="none"
                >
                  <path
                    d={item.sparkPath}
                    stroke={item.sparkColor}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 36 36"
                  className="hidden size-9 shrink-0 drop-shadow-xs sm:block"
                >
                  <circle cx="18" cy="18" r="16" fill="var(--card)" stroke="var(--border)" strokeWidth="1.5" />
                  <circle cx="18" cy="18" r="13" fill="var(--surface-soft)" fillOpacity="0.6" />
                  <line x1="18" y1="18" x2="18" y2="10" stroke="#18231D" strokeWidth="1.6" strokeLinecap="round" />
                  <line x1="18" y1="18" x2="23" y2="20" stroke="#397A5B" strokeWidth="1.6" strokeLinecap="round" />
                  <circle cx="18" cy="18" r="1.8" fill="#397A5B" />
                </svg>
              )}
            </Link>
          )
        })}
      </section>

      {/* Search, type/tag filtering, sorting and view preferences */}
      <section className="space-y-3" aria-label="Search and filter notes">
        <div className="aurora-bento-card flex flex-col gap-2.5 rounded-2xl p-2 lg:flex-row lg:items-center">
          <div className="relative flex h-10 min-w-0 flex-1 items-center rounded-xl border border-border/80 bg-background/75 px-3.5 transition-all focus-within:border-primary/50 focus-within:bg-card focus-within:ring-2 focus-within:ring-ring/20">
            <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <label htmlFor="notes-search" className="sr-only">
              Search notes
            </label>
            <input
              id="notes-search"
              ref={searchInputRef}
              type="search"
              placeholder="Search in your notes…"
              className="h-full w-full bg-transparent px-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground/80 [&::-webkit-search-cancel-button]:hidden"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {notes.isFetching && !notes.isPending && (
              <LoaderCircle className="size-4 shrink-0 animate-spin text-primary" aria-label="Searching" />
            )}
            {search !== '' ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch('')
                  searchInputRef.current?.focus()
                }}
                className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-soft hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" />
              </button>
            ) : (
              <kbd className="hidden rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
                /
              </kbd>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="w-32 sm:w-36">
              <Select value={activeType || ALL_TYPES_VALUE} onValueChange={setTypeFilter}>
                <SelectTrigger aria-label="Filter by note type" className="h-10 rounded-xl border-border/80 bg-background/75">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_TYPES_VALUE}>All Types</SelectItem>
                  {NOTE_TYPES.map((type) => (
                    <SelectItem key={type.key} value={type.key}>
                      {type.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="min-w-0 sm:w-36">
              <Select
                value={tag || ALL_TAGS_VALUE}
                onValueChange={(value) => setTagFilter(value)}
                disabled={tags.isPending}
              >
                <SelectTrigger aria-label="Filter by tag" className="h-10 rounded-xl border-border/80 bg-background/75">
                  <div className="flex items-center gap-1.5 truncate">
                    <Hash className="size-3.5 shrink-0 text-muted-foreground" />
                    <SelectValue placeholder={tags.isPending ? 'Loading…' : 'All Tags'} />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_TAGS_VALUE}>All Tags</SelectItem>
                  {tags.isError && (
                    <SelectItem value="__tags_error__" disabled>
                      Tags unavailable
                    </SelectItem>
                  )}
                  {!tags.isPending && !tags.isError && allTags.length === 0 && (
                    <SelectItem value="__no_tags__" disabled>
                      No tags yet
                    </SelectItem>
                  )}
                  {allTags.map((name) => (
                    <SelectItem key={name} value={name}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="w-40 sm:w-44">
              <Select value={sort} onValueChange={(value) => setSort(value as NoteSort)}>
                <SelectTrigger aria-label="Sort notes" className="h-10 rounded-xl border-border/80 bg-background/75">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="updated">Sort: Recently Updated</SelectItem>
                  <SelectItem value="created">Sort: Recently Created</SelectItem>
                  <SelectItem value="title">Sort: Alphabetical</SelectItem>
                  <SelectItem value="oldest">Sort: Oldest First</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div
              className="flex h-10 shrink-0 items-center gap-1 rounded-xl border border-border/80 bg-surface-soft p-1"
              role="group"
              aria-label="Layout view"
            >
              {(['grid', 'list'] as const).map((item) => {
                const Icon = item === 'grid' ? LayoutGrid : ListIcon
                return (
                  <button
                    key={item}
                    type="button"
                    aria-label={`${item === 'grid' ? 'Grid' : 'List'} view`}
                    aria-pressed={viewMode === item}
                    onClick={() => setLayout(item)}
                    className={cn(
                      'flex size-8 items-center justify-center rounded-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      viewMode === item
                        ? 'bg-[#17231D] text-white shadow-xs dark:bg-primary dark:text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <Icon className="size-4" />
                  </button>
                )
              })}
            </div>

            <Button
              type="button"
              variant={showFilters ? 'soft' : 'outline'}
              size="sm"
              className="h-10 rounded-xl px-3"
              aria-label={showFilters ? 'Hide advanced filters' : 'Show advanced filters'}
              aria-expanded={showFilters}
              onClick={() => setShowFilters((value) => !value)}
            >
              <SlidersHorizontal className="size-4" />
              <span className="hidden sm:inline">Filters</span>
            </Button>
          </div>
        </div>

        {showFilters && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={TRANSITION_FAST}
            className="flex flex-wrap items-end gap-3 rounded-xl border border-border/70 bg-card/70 p-3"
            aria-label="Advanced filters"
          >
            <div className="space-y-1.5">
              <label htmlFor="sort-notes" className="text-[11px] font-medium text-muted-foreground">
                Sort by
              </label>
              <div className="w-44">
                <Select value={sort} onValueChange={(value) => setSort(value as NoteSort)}>
                  <SelectTrigger id="sort-notes" className="h-9 rounded-lg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="updated">Recently modified</SelectItem>
                    <SelectItem value="created">Recently created</SelectItem>
                    <SelectItem value="title">Alphabetical</SelectItem>
                    <SelectItem value="oldest">Oldest first</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="date-from" className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <CalendarClock className="size-3" /> From
              </label>
              <Input
                id="date-from"
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(event) => setDateFrom(event.target.value)}
                className="h-9 w-40 rounded-lg bg-card/85"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="date-to" className="text-[11px] font-medium text-muted-foreground">
                To
              </label>
              <Input
                id="date-to"
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(event) => setDateTo(event.target.value)}
                className="h-9 w-40 rounded-lg bg-card/85"
              />
            </div>
            {filtering && (
              <Button type="button" variant="ghost" size="sm" onClick={clearAllFilters}>
                <X className="size-3.5" />
                Clear all
              </Button>
            )}
          </motion.div>
        )}

        {allTags.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" aria-label="Quick tag filters">
            <button
              type="button"
              onClick={() => setTagFilter('')}
              className={cn(
                'inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                tag === ''
                  ? 'border-primary/30 bg-primary text-primary-foreground'
                  : 'border-border/80 bg-card/80 text-muted-foreground hover:bg-card hover:text-foreground',
              )}
            >
              All
            </button>
            {allTags.slice(0, 10).map((name) => {
              const active = tag === name
              const tone = getTagTone(name)
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setTagFilter(active ? '' : name)}
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'border-primary/35 bg-primary text-primary-foreground'
                      : 'border-border/80 bg-card/85 text-foreground/80 hover:border-border hover:bg-card',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn('size-1.5 rounded-full', active ? 'bg-white' : tone.dot)}
                  />
                  {name}
                </button>
              )
            })}
          </div>
        )}
      </section>

      {notes.isPending && (
        <div
          className={cn(
            viewMode === 'grid'
              ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'
              : 'space-y-2',
          )}
          aria-label="Loading notes"
        >
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div
              key={item}
              className={cn(
                'flex flex-col justify-between rounded-xl border border-border/60 bg-card p-5',
                viewMode === 'grid' ? 'min-h-44' : 'h-16',
              )}
            >
              <div className="space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className={cn('h-4 w-full', viewMode === 'list' && 'hidden')} />
              </div>
              <div className="flex items-center justify-between pt-4">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-4 w-20" />
              </div>
            </div>
          ))}
        </div>
      )}

      {notes.isError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/25 bg-destructive/8 px-4 py-3 text-sm text-destructive"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="size-4 shrink-0" />
            <div>
              <p className="font-semibold">Couldn’t load your notes</p>
              <p className="text-xs text-destructive/85">{friendlyMessage(notes.error)}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => void notes.refetch()}>
            <RefreshCw className="size-3.5" />
            Try again
          </Button>
        </div>
      )}

      {!notes.isError && notes.data?.data.length === 0 && (
        <Card className="aurora-bento-card rounded-2xl border-dashed bg-card/85">
          <CardContent className="flex flex-col items-center gap-4 py-14 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl border border-primary/15 bg-accent/80 text-primary shadow-xs">
              {filtering ? (
                <Search className="size-6" />
              ) : mode === 'reminders' ? (
                <CheckCircle2 className="size-6" />
              ) : mode === 'favourites' ? (
                <Star className="size-6" />
              ) : mode === 'pinned' ? (
                <Pin className="size-6" />
              ) : mode === 'recent' ? (
                <Clock3 className="size-6" />
              ) : mode === 'archived' ? (
                <Archive className="size-6" />
              ) : (
                <FileText className="size-6" />
              )}
            </div>
            <div className="space-y-1.5">
              <h2 className="font-[family-name:var(--font-display)] text-base font-semibold text-foreground">
                {debouncedSearch
                  ? 'No search results'
                  : tag
                    ? `No notes tagged #${tag}`
                    : filtering
                      ? 'No matching notes'
                      : mode === 'favourites'
                        ? 'No favourite notes yet'
                        : mode === 'pinned'
                          ? 'No pinned notes'
                          : mode === 'recent'
                            ? 'No recent activity'
                            : mode === 'archived'
                              ? 'Nothing in your archive'
                              : mode === 'reminders'
                                ? 'All caught up on reminders'
                                : 'Your Aurora workspace is ready'}
              </h2>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                {filtering
                  ? `Nothing matches ${debouncedSearch ? `“${debouncedSearch}”` : 'the current filters'}. Try a different search or reset your filters.`
                  : mode === 'favourites'
                    ? 'Star important notes from the card menu or editor to keep them in quick reach.'
                    : mode === 'pinned'
                      ? 'Pin key notes to keep them anchored at the top of your workflow.'
                      : mode === 'recent'
                        ? 'Notes you create or edit will appear here in chronological order.'
                        : mode === 'archived'
                          ? 'Notes you archive stay safely stored here without cluttering your workspace.'
                          : mode === 'reminders'
                            ? 'Add a reminder inside any note and it will show up here when scheduled.'
                            : 'Create your first note or capture a quick thought above to begin.'}
              </p>
            </div>
            {filtering ? (
              <Button variant="outline" className="rounded-xl" onClick={clearAllFilters}>
                Clear filters
              </Button>
            ) : mode === 'all' ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button variant="soft" className="rounded-xl" onClick={requestQuickDraft}>
                  <SquarePen className="size-4" />
                  Quick Draft
                </Button>
                <Button asChild className="rounded-xl">
                  <Link to="/notes/new">
                    <Plus className="size-4" />
                    Create your first note
                  </Link>
                </Button>
              </div>
            ) : (
              <Button asChild variant="outline" className="rounded-xl">
                <Link to="/">Browse all notes</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {!notes.isError && notes.data && noteItems.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">{copy.label}</h2>
            <span className="text-[11px] text-muted-foreground">
              {totalNotes} {totalNotes === 1 ? 'note' : 'notes'}
            </span>
          </div>
          <div className={cn('grid grid-cols-1 gap-5', mode === 'all' && 'xl:grid-cols-12')}>
            <div className={cn(mode === 'all' ? 'xl:col-span-9' : 'col-span-full')}>
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {noteItems.map((note, index) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      view="grid"
                      query={debouncedSearch}
                      activeTag={tag}
                      index={index}
                      onTagClick={(nextTag) => setTagFilter(nextTag === tag ? '' : nextTag)}
                      onShare={setPendingShare}
                      onDelete={setPendingDelete}
                    />
                  ))}
                </div>
              ) : (
                <div className="paper-sheet overflow-hidden rounded-2xl border border-border">
                  {noteItems.map((note, index) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      view="list"
                      query={debouncedSearch}
                      activeTag={tag}
                      index={index}
                      onTagClick={(nextTag) => setTagFilter(nextTag === tag ? '' : nextTag)}
                      onShare={setPendingShare}
                      onDelete={setPendingDelete}
                    />
                  ))}
                </div>
              )}
            </div>

            {mode === 'all' && (totalSummary.data?.data.length ?? 0) > 0 && (
              <aside
                aria-label="Recent activity"
                className="aurora-bento-card h-fit rounded-2xl p-4 xl:col-span-3"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-[family-name:var(--font-display)] text-sm font-semibold text-foreground">
                    Recent Activity
                  </h3>
                  <Link
                    to="/recent"
                    className="inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
                  >
                    View all
                    <ArrowUpRight className="size-3" />
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {(totalSummary.data?.data ?? []).slice(0, 4).map((recentNote) => (
                    <Link
                      key={recentNote.id}
                      to={`/notes/${recentNote.id}`}
                      className="group flex items-start gap-2.5 rounded-xl p-2 transition-colors hover:bg-surface-soft/80"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg',
                          recentNote.is_favourite
                            ? 'bg-amber-500/12 text-amber-600'
                            : recentNote.is_pinned
                              ? 'bg-sky-500/12 text-sky-600'
                              : 'bg-accent text-primary',
                        )}
                      >
                        {recentNote.is_favourite ? (
                          <Star className="size-3.5 fill-current" />
                        ) : recentNote.is_pinned ? (
                          <Pin className="size-3.5" />
                        ) : (
                          <FileText className="size-3.5" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-foreground transition-colors group-hover:text-primary">
                          {recentNote.title}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Updated {formatRelativeTime(recentNote.updated_at)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </aside>
            )}
          </div>

          {notes.data.meta.last_page > 1 && (
            <motion.nav
              transition={TRANSITION_FAST}
              aria-label="Notes pagination"
              className="flex items-center justify-center gap-3 pt-2 text-sm"
            >
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                Previous
              </Button>
              <span className="rounded-lg bg-surface-soft px-3 py-1 text-xs font-medium text-muted-foreground">
                Page {notes.data.meta.current_page} of {notes.data.meta.last_page}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= notes.data.meta.last_page}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </motion.nav>
          )}
        </>
      )}

      <ShareDialog
        note={pendingShare ?? undefined}
        open={pendingShare !== null}
        onOpenChange={(open) => {
          if (!open) setPendingShare(null)
        }}
      />

      <DeleteNoteDialog
        note={pendingDelete ?? undefined}
        open={pendingDelete !== null}
        busy={remove.isPending}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null)
        }}
        onConfirm={() => {
          if (!pendingDelete) return
          void remove.mutateAsync(pendingDelete.id).then(() => setPendingDelete(null))
        }}
      />
    </div>
  )
}
