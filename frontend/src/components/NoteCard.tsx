import {
  Archive,
  ArchiveRestore,
  CalendarClock,
  Clock3,
  Heart,
  ListChecks,
  MoreHorizontal,
  Pin,
  PinOff,
  Share2,
  Star,
  Trash2,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Note } from '../lib/api'
import { EASE_EDITORIAL } from '../lib/motion'
import { checklistProgress, typeDetails, typeIcon } from '../lib/notebook'
import { useArchiveNote, useRestoreNote, useUpdateNote } from '../lib/queries'
import { getTagTone } from '../lib/tags'
import { cn, formatRelativeTime } from '../lib/utils'
import { Highlight } from './Highlight'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'

const TYPE_THUMBNAIL_STYLES: Record<string, { bg: string; iconColor: string }> = {
  study: {
    bg: 'from-indigo-50 to-sky-100/80 dark:from-indigo-950/50 dark:to-sky-900/30',
    iconColor: 'text-indigo-600 dark:text-indigo-300',
  },
  work: {
    bg: 'from-emerald-50 to-teal-100/75 dark:from-emerald-950/50 dark:to-teal-900/30',
    iconColor: 'text-emerald-700 dark:text-emerald-300',
  },
  ideas: {
    bg: 'from-amber-50 to-yellow-100/80 dark:from-amber-950/50 dark:to-yellow-900/30',
    iconColor: 'text-amber-600 dark:text-amber-300',
  },
  meeting: {
    bg: 'from-violet-50 to-purple-100/75 dark:from-violet-950/50 dark:to-purple-900/30',
    iconColor: 'text-violet-600 dark:text-violet-300',
  },
  todo: {
    bg: 'from-teal-50 to-emerald-100/75 dark:from-teal-950/50 dark:to-emerald-900/30',
    iconColor: 'text-teal-700 dark:text-teal-300',
  },
  journal: {
    bg: 'from-rose-50 to-pink-100/75 dark:from-rose-950/50 dark:to-pink-900/30',
    iconColor: 'text-rose-600 dark:text-rose-300',
  },
  research: {
    bg: 'from-purple-50 to-fuchsia-100/75 dark:from-purple-950/50 dark:to-fuchsia-900/30',
    iconColor: 'text-purple-600 dark:text-purple-300',
  },
  technical: {
    bg: 'from-slate-100 to-zinc-200/70 dark:from-slate-900/70 dark:to-zinc-800/50',
    iconColor: 'text-slate-700 dark:text-slate-300',
  },
  personal: {
    bg: 'from-orange-50 to-rose-100/75 dark:from-orange-950/50 dark:to-rose-900/30',
    iconColor: 'text-orange-600 dark:text-orange-300',
  },
  general: {
    bg: 'from-[#E7F3EC] to-[#D4EADF]/80 dark:from-[#1D2E25] dark:to-[#16231C]',
    iconColor: 'text-[#397A5B] dark:text-[#8BC9A5]',
  },
}

interface NoteCardProps {
  note: Note
  view: 'grid' | 'list'
  query?: string
  activeTag?: string
  index?: number
  onTagClick: (tag: string) => void
  onShare: (note: Note) => void
  onDelete: (note: Note) => void
}

export function NoteCard({
  note,
  view,
  query = '',
  activeTag = '',
  index = 0,
  onTagClick,
  onShare,
  onDelete,
}: NoteCardProps) {
  const [error, setError] = useState<string | null>(null)
  const update = useUpdateNote()
  const archive = useArchiveNote()
  const restore = useRestoreNote()
  const details = typeDetails(note.type)
  const TypeIcon = typeIcon(note.type)
  const progress = checklistProgress(note)
  const busy = update.isPending || archive.isPending || restore.isPending

  function run(action: () => Promise<unknown>) {
    setError(null)
    void action().catch(() => setError('That action could not be completed.'))
  }

  function toggle(field: 'is_pinned' | 'is_favourite') {
    run(() => update.mutateAsync({ id: note.id, payload: { [field]: !note[field] } }))
  }

  const visibleTags = note.tags.slice(0, view === 'grid' ? 3 : 2)
  const extraTags = note.tags.length - visibleTags.length

  const tags = (
    <>
      {visibleTags.map((name) => (
        <button
          key={name}
          type="button"
          title={`Filter by ${name}`}
          onClick={() => onTagClick(name === activeTag ? '' : name)}
          className={cn(
            'inline-flex max-w-28 items-center truncate rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            name === activeTag
              ? 'border-primary bg-primary text-primary-foreground'
              : getTagTone(name).badge,
          )}
        >
          #{name}
        </button>
      ))}
      {extraTags > 0 && (
        <Badge variant="outline" className="text-[11px]">
          +{extraTags}
        </Badge>
      )}
    </>
  )

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Actions for ${note.title}`}
          className="size-8 shrink-0 rounded-lg text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onSelect={() => toggle('is_pinned')} disabled={busy}>
          {note.is_pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
          {note.is_pinned ? 'Unpin note' : 'Pin note'}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => toggle('is_favourite')} disabled={busy}>
          <Star className={cn('size-4', note.is_favourite && 'fill-current text-amber-600')} />
          {note.is_favourite ? 'Remove favourite' : 'Add to favourites'}
        </DropdownMenuItem>
        {note.is_archived ? (
          <DropdownMenuItem
            disabled={busy}
            onSelect={() => run(() => restore.mutateAsync(note.id))}
          >
            <ArchiveRestore className="size-4" /> Restore note
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            disabled={busy}
            onSelect={() => run(() => archive.mutateAsync(note.id))}
          >
            <Archive className="size-4" /> Archive note
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onShare(note)}>
          <Share2 className="size-4" /> Share note
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onSelect={() => onDelete(note)}
        >
          <Trash2 className="size-4" /> Delete note
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )

  const flags = (
    <span className="flex shrink-0 items-center gap-1">
      {note.is_pinned && <Pin className="size-3 text-primary" aria-label="Pinned" />}
      {note.is_favourite && (
        <Star className="size-3 fill-current text-amber-600" aria-label="Favourite" />
      )}
      {note.reminder_at && (
        <CalendarClock className="size-3 text-primary" aria-label="Has a reminder" />
      )}
      {progress.total > 0 && (
        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-muted-foreground">
          <ListChecks className="size-3" />
          {progress.completed}/{progress.total}
        </span>
      )}
    </span>
  )

  const title = (
    <Highlight text={note.title} query={query} />
  )

  const preview = (
    <Highlight text={note.content_text || 'Empty note — click to start writing.'} query={query} />
  )

  if (view === 'list') {
    return (
      <motion.article
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, delay: Math.min(index * 0.02, 0.12), ease: EASE_EDITORIAL }}
        className="group flex flex-col gap-2 border-b border-border/70 px-5 py-3.5 transition-colors last:border-b-0 hover:bg-accent/35 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
      >
        <Link to={`/notes/${note.id}`} className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <span
              data-note-type={note.type}
              className="type-chip flex size-7 shrink-0 items-center justify-center rounded-lg"
              title={details.name}
            >
              <TypeIcon className="size-3.5" aria-hidden="true" />
            </span>
            <h2 className="truncate font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-foreground transition-colors group-hover:text-primary">
              {title}
            </h2>
            {flags}
          </div>
          <p className="mt-1 truncate pl-9 text-xs text-muted-foreground">{preview}</p>
        </Link>

        <div className="flex flex-wrap items-center gap-2 pl-9 sm:shrink-0 sm:pl-0">
          {tags}
          <time
            dateTime={note.updated_at}
            className="whitespace-nowrap text-[11px] font-medium text-muted-foreground sm:ml-2"
          >
            {formatRelativeTime(note.updated_at)}
          </time>
          <div className="ml-auto flex items-center gap-0.5 sm:ml-1">{menu}</div>
        </div>
        {error && (
          <p role="alert" className="pl-9 text-[11px] font-medium text-destructive sm:pl-0">
            {error}
          </p>
        )}
      </motion.article>
    )
  }

  const thumbStyle = TYPE_THUMBNAIL_STYLES[note.type] ?? {
    bg: 'from-[#E7F3EC] to-[#D4EADF]/80 dark:from-[#1D2E25] dark:to-[#16231C]',
    iconColor: 'text-[#397A5B] dark:text-[#8BC9A5]',
  }

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.18), ease: EASE_EDITORIAL }}
      className={cn(
        'aurora-bento-card group relative flex flex-col justify-between rounded-2xl p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_14px_30px_-14px_rgba(24,35,29,0.14)]',
        note.is_pinned && 'ring-1 ring-primary/15',
      )}
    >
      <div className="flex gap-3.5">
        {/* Left Pastel Type Illustration Thumbnail */}
        <Link
          to={`/notes/${note.id}`}
          aria-hidden="true"
          tabIndex={-1}
          className={cn(
            'relative flex w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br sm:w-24',
            thumbStyle.bg,
          )}
        >
          <span className="absolute -bottom-3 -right-3 size-12 rounded-full bg-white/35 dark:bg-white/5" />
          <TypeIcon
            className={cn(
              'relative z-10 size-8 transition-transform duration-200 group-hover:scale-110',
              thumbStyle.iconColor,
            )}
          />
        </Link>

        {/* Right Card Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center justify-between gap-2">
            <span
              data-note-type={note.type}
              className="type-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
            >
              <TypeIcon className="size-3" aria-hidden="true" />
              <span className="truncate">{details.name}</span>
            </span>
            {flags}
          </div>

          <Link
            to={`/notes/${note.id}`}
            className="mt-2 line-clamp-1 font-[family-name:var(--font-display)] text-[15.5px] font-semibold leading-snug tracking-[-0.02em] text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {title}
          </Link>

          <Link to={`/notes/${note.id}`} className="mt-1 block flex-1">
            <p className="line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">
              {preview}
            </p>
          </Link>

          {note.tags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1">
              {tags}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-border/65 pt-2.5">
        <time
          dateTime={note.updated_at}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground"
        >
          <Clock3 className="size-3" aria-hidden="true" />
          {formatRelativeTime(note.updated_at)}
        </time>

        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={busy}
            aria-label={note.is_favourite ? 'Remove favourite' : 'Add to favourites'}
            onClick={() => toggle('is_favourite')}
            className="size-7 rounded-lg text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600"
          >
            <Heart
              className={cn(
                'size-3.5',
                note.is_favourite && 'fill-rose-500 text-rose-500',
              )}
            />
          </Button>
          {menu}
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-[11px] font-medium text-destructive">
          {error}
        </p>
      )}
    </motion.article>
  )
}
