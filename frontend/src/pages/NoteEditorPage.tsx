import type { JSONContent } from '@tiptap/core'
import {
  ArrowLeft,
  Bell,
  CircleAlert,
  CircleCheck,
  Link2,
  LoaderCircle,
  Maximize2,
  Minimize2,
  PencilLine,
  Pin,
  PinOff,
  Save,
  Share2,
  Star,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { DeleteNoteDialog } from '../components/DeleteNoteDialog'
import { NoteLinkDialog } from '../components/NoteLinkDialog'
import { NoteTypePicker } from '../components/NoteTypePicker'
import { RelatedNotes } from '../components/RelatedNotes'
import { ShareDialog } from '../components/ShareDialog'
import { TagInput } from '../components/TagInput'
import { TipTapEditor } from '../components/TipTapEditor'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card, CardContent } from '../components/ui/card'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select'
import { Skeleton } from '../components/ui/skeleton'
import { friendlyMessage, type NoteTypeKey } from '../lib/api'
import { TRANSITION_STANDARD } from '../lib/motion'
import { countChecklist, NOTE_TYPES, templateDocument, typeIcon } from '../lib/notebook'
import {
  useDeleteNote,
  useDeleteNoteLink,
  useNote,
  useSaveNote,
  useTags,
  useUpdateNote,
} from '../lib/queries'
import { cn, estimateReadingMinutes, formatDateTime } from '../lib/utils'

const EMPTY: JSONContent = { type: 'doc', content: [{ type: 'paragraph' }] }

type SaveStatus = 'clean' | 'dirty' | 'saving' | 'saved' | 'error'

const SAVE_STATUS: Record<Exclude<SaveStatus, 'clean'>, { label: string; icon: LucideIcon }> = {
  dirty: { label: 'Unsaved changes', icon: PencilLine },
  saving: { label: 'Saving…', icon: LoaderCircle },
  saved: { label: 'Saved', icon: CircleCheck },
  error: { label: 'Save failed', icon: CircleAlert },
}

function textOf(document: JSONContent): string {
  if (document.type === 'text') return document.text ?? ''
  return (document.content ?? []).map(textOf).join(' ')
}

function toLocalInput(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export function NoteEditorPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const invalidId = id !== undefined && !/^\d+$/u.test(id)
  const noteId = id !== undefined && /^\d+$/u.test(id) ? Number(id) : undefined
  const typeParam = (searchParams.get('type') ?? 'general') as NoteTypeKey
  const templateParam = searchParams.get('template') ?? ''
  const choosingType = noteId === undefined && !searchParams.has('type') && templateParam === ''

  const note = useNote(noteId)
  const tags = useTags()
  const save = useSaveNote()
  const remove = useDeleteNote()
  const update = useUpdateNote()
  const removeLink = useDeleteNoteLink(noteId ?? 'none')

  const [title, setTitle] = useState('')
  const [content, setContent] = useState<JSONContent>(EMPTY)
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [noteType, setNoteType] = useState<NoteTypeKey>(typeParam)
  const [templateKey, setTemplateKey] = useState<string | null>(templateParam || null)
  const [reminderAt, setReminderAt] = useState('')
  const [sharing, setSharing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [linksOpen, setLinksOpen] = useState(false)
  const [focusMode, setFocusMode] = useState(false)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(noteId === undefined ? 'dirty' : 'clean')

  const loadedKey = noteId === undefined ? `new-${templateParam}-${typeParam}` : `note-${noteId}`
  const currentKey = useMemo(
    () =>
      loadedKey +
      `-${note.data?.updated_at ?? ''}-${noteType}-${templateKey ?? ''}`,
    [loadedKey, note.data?.updated_at, noteType, templateKey],
  )

  useEffect(() => {
    if (note.data) {
      setTitle(note.data.title)
      setContent(note.data.content ?? EMPTY)
      setSelectedTags(note.data.tags)
      setNoteType(note.data.type)
      setTemplateKey(note.data.template_key)
      setReminderAt(toLocalInput(note.data.reminder_at))
    } else if (noteId === undefined) {
      setTitle('')
      setSelectedTags([])
      setNoteType(typeParam)
      setTemplateKey(templateParam || null)
      setContent(templateParam ? templateDocument(templateParam) : EMPTY)
      setReminderAt('')
    }
    setSaveStatus(note.data === undefined ? 'dirty' : 'clean')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedKey, note.data?.updated_at])

  const trimmedTitle = title.trim()
  const canSave = trimmedTitle.length > 0 && trimmedTitle.length <= 255 && !save.isPending

  const plainText = useMemo(() => textOf(content).trim(), [content])
  const wordCount = plainText === '' ? 0 : plainText.split(/\s+/u).length
  const characterCount = plainText.length

  const readingMinutes = estimateReadingMinutes(wordCount)
  const reminderValue = reminderAt === '' ? null : new Date(reminderAt)
  const reminderIso =
    reminderValue && !Number.isNaN(reminderValue.getTime()) ? reminderValue.toISOString() : null
  const localChecklist = countChecklist(content)
  const checklist = note.data
    ? { total: note.data.checklist_total, completed: note.data.checklist_completed }
    : localChecklist
  const statusConfig = saveStatus === 'clean' ? null : SAVE_STATUS[saveStatus]
  const statusBadge = statusConfig ? (
    <Badge
      variant={
        saveStatus === 'error' ? 'destructive' : saveStatus === 'saved' ? 'soft' : 'secondary'
      }
      className="gap-1 font-medium"
      aria-live="polite"
    >
      <statusConfig.icon
        className={cn('size-3', saveStatus === 'saving' && 'animate-spin')}
      />
      {statusConfig.label}
    </Badge>
  ) : null

  async function handleSave() {
    if (!canSave) return
    setSaveStatus('saving')
    try {
      const response = await save.mutateAsync({
        id: noteId,
        payload: {
          title: trimmedTitle,
          content,
          content_text: textOf(content),
          tags: selectedTags,
          type: noteType,
          template_key: templateKey,
          reminder_at: reminderIso,
        },
      })
      setSaveStatus('saved')
      if (noteId === undefined) {
        navigate(`/notes/${response.data.id}`, { replace: true })
      }
    } catch {
      setSaveStatus('error')
    }
  }

  const saveRef = useRef(handleSave)
  saveRef.current = handleSave

  // Support Cmd/Ctrl + S to save cleanly inside the editor.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void saveRef.current()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    const previousTitle = document.title
    document.title = trimmedTitle ? `${trimmedTitle} — Noted` : 'New note — Noted'
    return () => {
      document.title = previousTitle
    }
  }, [trimmedTitle])

  if (choosingType) {
    return (
      <NoteTypePicker
        onSelect={(type, template) => {
          const params = new URLSearchParams({ type })
          if (template) params.set('template', template)
          navigate(`/notes/new?${params.toString()}`)
        }}
      />
    )
  }

  if (invalidId) {
    return (
      <div className="mx-auto max-w-xl">
        <Card className="rounded-2xl">
          <CardContent className="space-y-4 p-6">
            <p role="alert" className="text-sm text-destructive">
              Note not found.
            </p>
            <Button asChild variant="outline">
              <Link to="/">Back to notes</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (noteId !== undefined && note.isPending) {
    return (
      <div className="mx-auto max-w-[800px] space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-36" />
        </div>
        <div className="paper-sheet space-y-5 rounded-2xl border border-border/60 p-6 sm:p-10">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    )
  }

  if (noteId !== undefined && note.isError) {
    return (
      <div className="mx-auto max-w-xl">
        <Card className="rounded-2xl">
          <CardContent className="space-y-4 p-6">
            <p role="alert" className="text-sm text-destructive">
              {friendlyMessage(note.error)}
            </p>
            <Button asChild variant="outline">
              <Link to="/">Back to notes</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={TRANSITION_STANDARD}
      className={cn(
        'mx-auto space-y-5 transition-[max-width] duration-300',
        focusMode ? 'max-w-[720px]' : 'max-w-5xl',
      )}
    >
      {/* Top Action Bar */}
      {focusMode ? (
        <div className="aurora-bento-card flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-medium text-muted-foreground">Focus mode</span>
            {statusBadge}
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              disabled={!canSave}
              className="rounded-xl shadow-xs"
              onClick={() => void handleSave()}
            >
              <Save className="size-4" />
              {save.isPending ? 'Saving…' : 'Save'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-xl text-muted-foreground"
              aria-label="Exit focus mode"
              title="Exit focus mode"
              onClick={() => setFocusMode(false)}
            >
              <Minimize2 className="size-4" />
              <span className="hidden sm:inline">Exit focus</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="aurora-bento-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <Button asChild variant="ghost" size="sm" className="rounded-xl text-muted-foreground">
              <Link to="/">
                <ArrowLeft className="size-4" />
                All notes
              </Link>
            </Button>
            {statusBadge}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-xl text-muted-foreground"
              aria-label="Focus mode"
              title="Focus mode"
              onClick={() => setFocusMode(true)}
            >
              <Maximize2 className="size-4" />
              <span className="hidden sm:inline">Focus</span>
            </Button>
            {note.data && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={cn(
                    'size-8 rounded-xl',
                    note.data.is_pinned ? 'bg-accent text-primary' : 'text-muted-foreground',
                  )}
                  aria-label={note.data.is_pinned ? 'Unpin note' : 'Pin note'}
                  title={note.data.is_pinned ? 'Unpin note' : 'Pin note'}
                  onClick={() =>
                    void update.mutateAsync({
                      id: note.data!.id,
                      payload: { is_pinned: !note.data!.is_pinned },
                    })
                  }
                >
                  {note.data.is_pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={cn(
                    'size-8 rounded-xl',
                    note.data.is_favourite ? 'bg-amber-500/10 text-amber-600' : 'text-muted-foreground',
                  )}
                  aria-label={note.data.is_favourite ? 'Remove favourite' : 'Add to favourites'}
                  title={note.data.is_favourite ? 'Remove favourite' : 'Add to favourites'}
                  onClick={() =>
                    void update.mutateAsync({
                      id: note.data!.id,
                      payload: { is_favourite: !note.data!.is_favourite },
                    })
                  }
                >
                  <Star
                    className={cn(
                      'size-4',
                      note.data.is_favourite && 'fill-current text-amber-600',
                    )}
                  />
                </Button>
                <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setSharing(true)}>
                  <Share2 className="size-4" />
                  Share
                </Button>
              </>
            )}
            {note.data && (
              <Button
                variant="ghost"
                size="sm"
                className="rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                onClick={() => setDeleting(true)}
              >
                <Trash2 className="size-4" />
                <span className="hidden sm:inline">Delete</span>
              </Button>
            )}
            <Button
              size="sm"
              disabled={!canSave}
              className="rounded-xl shadow-xs"
              onClick={() => void handleSave()}
            >
              <Save className="size-4" />
              {save.isPending ? 'Saving…' : 'Save note'}
            </Button>
          </div>
        </div>
      )}

      {/* Distraction-Free Aurora Writing Surface + Material Writing Stats Rail */}
      <div className={cn('grid grid-cols-1 gap-5', !focusMode && 'lg:grid-cols-12')}>
        <div
          className={cn(
            'skeuo-paper rounded-3xl border border-border px-5 py-7 sm:px-11 sm:py-10',
            focusMode ? 'col-span-full' : 'lg:col-span-9',
          )}
        >
          <div className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="note-title" className="sr-only">
                Title
              </Label>
              <input
                id="note-title"
                value={title}
                maxLength={255}
                placeholder="Untitled note"
                className="w-full border-0 bg-transparent px-0 font-[family-name:var(--font-display)] text-3xl font-bold tracking-[-0.03em] text-foreground outline-none placeholder:text-muted-foreground/45 sm:text-[2.25rem]"
                onChange={(event) => {
                  setTitle(event.target.value)
                  setSaveStatus('dirty')
                }}
              />
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                {note.data ? (
                  <span>Updated {formatDateTime(note.data.updated_at)}</span>
                ) : (
                  <span>New draft</span>
                )}
                <span aria-hidden="true">·</span>
                <span>
                  {wordCount} {wordCount === 1 ? 'word' : 'words'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {characterCount} {characterCount === 1 ? 'character' : 'characters'}
                </span>
                {wordCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{readingMinutes} min read</span>
                  </>
                )}
                {checklist.total > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {checklist.completed}/{checklist.total} tasks
                    </span>
                  </>
                )}
              </div>
            </div>

            {!focusMode && (
              <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border/75 bg-surface-soft/55 p-3">
                <div className="min-w-40 flex-1 space-y-1.5">
                  <Label htmlFor="note-type" className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                    Note type
                  </Label>
                  <Select
                    value={noteType}
                    onValueChange={(value) => {
                      setNoteType(value as NoteTypeKey)
                      setSaveStatus('dirty')
                    }}
                  >
                    <SelectTrigger id="note-type" className="h-10 rounded-xl bg-card">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {NOTE_TYPES.map((option) => {
                        const Icon = typeIcon(option.key)
                        return (
                          <SelectItem key={option.key} value={option.key}>
                            <span className="flex items-center gap-2">
                              <Icon className="size-3.5 text-muted-foreground" />
                              {option.name}
                            </span>
                          </SelectItem>
                        )
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="min-w-48 flex-1 space-y-1.5">
                  <Label htmlFor="note-reminder" className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
                    <Bell className="size-3" />
                    Reminder
                  </Label>
                  <Input
                    id="note-reminder"
                    type="datetime-local"
                    value={reminderAt}
                    onChange={(event) => {
                      setReminderAt(event.target.value)
                      setSaveStatus('dirty')
                    }}
                    className="h-10 rounded-xl bg-card"
                    aria-describedby="note-reminder-help"
                  />
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-10 rounded-xl"
                  disabled={!note.data}
                  title={note.data ? undefined : 'Save the note before linking it'}
                  onClick={() => setLinksOpen(true)}
                >
                  <Link2 className="size-4" />
                  Link notes
                </Button>
              </div>
            )}

            {!focusMode && reminderAt !== '' && (
              <p id="note-reminder-help" className="text-[11px] text-muted-foreground">
                Save to apply this reminder. Due reminders appear in your workspace.
              </p>
            )}

            {!focusMode && note.data?.linked_notes && note.data.linked_notes.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  Linked
                </span>
                {note.data.linked_notes.map((linked) => (
                  <span
                    key={linked.id}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/8 py-0.5 pl-2.5 pr-1 text-xs text-foreground"
                  >
                    <Link to={`/notes/${linked.id}`} className="hover:text-primary hover:underline">
                      {linked.title}
                    </Link>
                    <button
                      type="button"
                      aria-label={`Unlink ${linked.title}`}
                      disabled={removeLink.isPending}
                      onClick={() => void removeLink.mutateAsync(linked.id)}
                      className="flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            {!focusMode && (
              <TagInput
                value={selectedTags}
                onChange={(nextTags) => {
                  setSelectedTags(nextTags)
                  setSaveStatus('dirty')
                }}
                suggestions={tags.data ?? []}
              />
            )}

            <TipTapEditor
              key={currentKey}
              value={content}
              onChange={(nextContent) => {
                setContent(nextContent)
                setSaveStatus('dirty')
              }}
              resetKey={currentKey}
            />

            {save.isError && (
              <p
                role="alert"
                className="rounded-lg border border-destructive/25 bg-destructive/8 px-3 py-2 text-sm text-destructive"
              >
                {friendlyMessage(save.error)}
              </p>
            )}
          </div>
        </div>

        {!focusMode && (
          <aside className="space-y-4 lg:col-span-3" aria-label="Writing statistics">
            <div className="material-card rounded-2xl p-5 space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  Words
                </p>
                <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-bold text-foreground">
                  {wordCount}
                </p>
              </div>
              <div className="border-t border-border/70 pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  Reading Time
                </p>
                <p className="mt-1 font-[family-name:var(--font-display)] text-lg font-semibold text-foreground">
                  {readingMinutes} min
                </p>
              </div>
              <div className="border-t border-border/70 pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  Characters
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">{characterCount}</p>
              </div>
              {checklist.total > 0 && (
                <div className="border-t border-border/70 pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                    Checklist
                  </p>
                  <p className="mt-1 text-sm font-semibold text-primary">
                    {checklist.completed}/{checklist.total} completed
                  </p>
                </div>
              )}
              <div className="flex items-end gap-1.5 pt-2" aria-hidden="true">
                {[28, 42, 36, 58, 48, 72, 62, 88].map((height, idx) => (
                  <span
                    key={idx}
                    style={{ height: `${Math.round((height / 100) * 32)}px` }}
                    className={cn(
                      'flex-1 rounded-t-sm',
                      idx >= 5 ? 'bg-primary' : 'bg-[#8BC9A5]/65',
                    )}
                  />
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>

      {note.data && (
        <>
          <RelatedNotes noteId={note.data.id} />
          <NoteLinkDialog
            noteId={note.data.id}
            linkedNotes={note.data.linked_notes ?? []}
            open={linksOpen}
            onOpenChange={setLinksOpen}
          />
        </>
      )}

      {note.data && (
        <ShareDialog note={note.data} open={sharing} onOpenChange={setSharing} />
      )}
      <DeleteNoteDialog
        note={note.data}
        open={deleting}
        busy={remove.isPending}
        onOpenChange={setDeleting}
        onConfirm={() => {
          if (!note.data) return
          void remove.mutateAsync(note.data.id).then(() => navigate('/'))
        }}
      />
    </motion.div>
  )
}
