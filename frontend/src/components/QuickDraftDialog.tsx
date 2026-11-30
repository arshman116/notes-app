import type { JSONContent } from '@tiptap/core'
import { ArrowRight, CircleAlert, CircleCheck, LoaderCircle, SquarePen } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { friendlyMessage, type Note, type NoteTypeKey } from '../lib/api'
import { NOTE_TYPES, typeIcon } from '../lib/notebook'
import { useSaveNote } from '../lib/queries'
import { Button } from './ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog'
import { Input } from './ui/input'
import { Label } from './ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select'
import { Textarea } from './ui/textarea'

interface QuickDraftDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

function draftDocument(body: string): JSONContent {
  const paragraphs = body
    .split(/\n{2,}/u)
    .map((block) => block.trim())
    .filter((block) => block !== '')
    .map<JSONContent>((block) => ({
      type: 'paragraph',
      content: [{ type: 'text', text: block.replace(/\s*\n\s*/gu, ' ') }],
    }))

  return {
    type: 'doc',
    content: paragraphs.length === 0 ? [{ type: 'paragraph' }] : paragraphs,
  }
}

export function QuickDraftDialog({ open, onOpenChange }: QuickDraftDialogProps) {
  const navigate = useNavigate()
  const save = useSaveNote()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [type, setType] = useState<NoteTypeKey>('general')
  const [savedNote, setSavedNote] = useState<Note | null>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const resetSave = save.reset

  useEffect(() => {
    if (!open) return
    setTitle('')
    setContent('')
    setType('general')
    setSavedNote(null)
    resetSave()
    const frame = window.requestAnimationFrame(() => titleRef.current?.focus())
    return () => window.cancelAnimationFrame(frame)
  }, [open, resetSave])

  const canSave =
    (title.trim() !== '' || content.trim() !== '') && !save.isPending && savedNote === null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave) return

    const body = content.trim()
    const noteTitle = (title.trim() || 'Untitled draft').slice(0, 255)

    try {
      const response = await save.mutateAsync({
        id: undefined,
        payload: {
          title: noteTitle,
          content: draftDocument(body),
          content_text: body,
          tags: [],
          type,
        },
      })
      setSavedNote(response.data)
    } catch {
      // The inline mutation error below is the user-facing feedback.
    }
  }

  function openFullEditor() {
    if (!savedNote) return
    onOpenChange(false)
    navigate(`/notes/${savedNote.id}`)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="relative max-w-[520px] gap-5 overflow-hidden rounded-3xl p-5 sm:p-6">
        <svg
          aria-hidden="true"
          viewBox="0 0 120 90"
          className="pointer-events-none absolute -right-2 -top-2 h-20 w-28 opacity-65"
          fill="none"
        >
          <path d="M115 5 C85 15, 65 35, 55 65 C80 55, 102 35, 115 5 Z" fill="#8BC9A5" fillOpacity="0.45" />
          <path d="M95 2 C72 20, 62 42, 64 72 C80 55, 92 32, 95 2 Z" fill="#397A5B" fillOpacity="0.35" />
        </svg>
        <DialogHeader className="relative z-10 space-y-2">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-primary">
              <SquarePen className="size-4" />
            </span>
            <div>
              <DialogTitle className="font-[family-name:var(--font-display)]">Quick Draft</DialogTitle>
              <DialogDescription>
                Capture an idea now. Polish it later in the full editor.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="quick-draft-title">Title</Label>
            <Input
              id="quick-draft-title"
              ref={titleRef}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={255}
              placeholder="Give this thought a name (optional)"
              disabled={savedNote !== null}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="quick-draft-type">Type</Label>
            <Select
              value={type}
              onValueChange={(value) => setType(value as NoteTypeKey)}
              disabled={savedNote !== null}
            >
              <SelectTrigger id="quick-draft-type" className="h-10 rounded-xl">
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

          <div className="space-y-2">
            <Label htmlFor="quick-draft-content">Content</Label>
            <Textarea
              id="quick-draft-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={6}
              maxLength={5000}
              placeholder="Write a few lines…"
              className="min-h-36 resize-none rounded-xl bg-card/85 leading-relaxed"
              disabled={savedNote !== null}
            />
            <p className="text-[11px] text-muted-foreground">
              Saved with the same notes API as your full editor.
            </p>
          </div>

          {save.isError && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive"
            >
              <CircleAlert className="mt-0.5 size-3.5 shrink-0" />
              {friendlyMessage(save.error)}
            </p>
          )}

          {savedNote && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-primary/20 bg-primary/10 px-3.5 py-3"
            >
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-semibold text-foreground">Draft saved</p>
                <p className="truncate text-xs text-muted-foreground">
                  “{savedNote.title}” is in your notes. The list is up to date.
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 border-t border-border/60 pt-4">
            {savedNote ? (
              <>
                <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                  Close
                </Button>
                <Button type="button" onClick={openFullEditor}>
                  Open full editor
                  <ArrowRight className="size-3.5" />
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="ghost" className="rounded-full" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="skeuo-pill-btn rounded-full px-4" disabled={!canSave}>
                  {save.isPending ? (
                    <LoaderCircle className="size-3.5 animate-spin" />
                  ) : (
                    <SquarePen className="size-3.5" />
                  )}
                  Save draft
                </Button>
              </>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
