import { Check, Link2, LoaderCircle, Search, Unlink } from 'lucide-react'
import { useEffect, useState } from 'react'
import { friendlyMessage } from '../lib/api'
import { useCreateNoteLink, useDeleteNoteLink, useNotes } from '../lib/queries'
import { cn } from '../lib/utils'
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

interface NoteLinkDialogProps {
  noteId: number
  linkedNotes: Array<{ id: number; title: string }>
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NoteLinkDialog({ noteId, linkedNotes, open, onOpenChange }: NoteLinkDialogProps) {
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [error, setError] = useState<string | null>(null)
  const link = useCreateNoteLink(noteId)
  const unlink = useDeleteNoteLink(noteId)
  const notes = useNotes({ search: debounced, perPage: 50, enabled: open })

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search), 220)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    if (!open) return
    setSearch('')
    setDebounced('')
    setError(null)
  }, [open])

  const linkedIds = new Set(linkedNotes.map((note) => note.id))
  const results = (notes.data?.data ?? []).filter((note) => note.id !== noteId)

  async function addLink(targetId: number) {
    setError(null)
    try {
      await link.mutateAsync(targetId)
    } catch (cause) {
      setError(friendlyMessage(cause))
    }
  }

  async function removeLink(targetId: number) {
    setError(null)
    try {
      await unlink.mutateAsync(targetId)
    } catch (cause) {
      setError(friendlyMessage(cause))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg gap-4 p-5 sm:p-6">
        <DialogHeader className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Link2 className="size-4" />
            </span>
            <div>
              <DialogTitle>Link notes</DialogTitle>
              <DialogDescription>
                Connect related notes. Links stay private to your workspace.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {linkedNotes.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Linked notes
            </p>
            <div className="max-h-32 space-y-1 overflow-y-auto">
              {linkedNotes.map((note) => (
                <div
                  key={note.id}
                  className="flex items-center gap-2 rounded-lg border border-border/70 bg-card/80 px-3 py-2"
                >
                  <Link2 className="size-3.5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                    {note.title}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-7 rounded-md text-muted-foreground hover:text-destructive"
                    aria-label={`Unlink ${note.title}`}
                    disabled={unlink.isPending}
                    onClick={() => void removeLink(note.id)}
                  >
                    <Unlink className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="relative flex items-center rounded-xl border border-border/70 bg-card/80 px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Find a note to link…"
            className="h-10 border-0 bg-transparent px-2 shadow-none focus-visible:ring-0"
            aria-label="Find a note to link"
          />
          {notes.isFetching && <LoaderCircle className="size-4 animate-spin text-primary" />}
        </div>

        <div className="max-h-64 space-y-1 overflow-y-auto" aria-label="Notes available to link">
          {results.map((note) => {
            const isLinked = linkedIds.has(note.id)
            return (
              <button
                key={note.id}
                type="button"
                disabled={isLinked || link.isPending}
                onClick={() => void addLink(note.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg border border-transparent px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isLinked
                    ? 'cursor-default text-muted-foreground'
                    : 'text-foreground hover:border-border/70 hover:bg-surface-soft',
                )}
              >
                <span className="min-w-0 flex-1 truncate font-medium">{note.title}</span>
                {isLinked ? (
                  <Check className="size-4 text-primary" aria-label="Already linked" />
                ) : (
                  <Link2 className="size-4 text-muted-foreground" aria-hidden="true" />
                )}
              </button>
            )
          })}
          {!notes.isPending && results.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              No other notes match “{debounced || search}”.
            </p>
          )}
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        )}

        <DialogFooter className="border-t border-border/60 pt-3">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
