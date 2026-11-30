import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Clock, Mail, Send, Share2, XCircle } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { errorMessage, friendlyMessage, type Note, type Share } from '../lib/api'
import { useCreateShare, useRevokeShare, useShares } from '../lib/queries'
import { formatDateTime } from '../lib/utils'
import { shareSchema, type ShareValues } from '../lib/validation'
import { Badge } from './ui/badge'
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
import { Skeleton } from './ui/skeleton'

function StatusBadge({ share }: { share: Share }) {
  if (share.status === 'active') {
    return (
      <Badge variant="soft" className="gap-1">
        <Check className="size-3" />
        Active
      </Badge>
    )
  }
  if (share.status === 'revoked') {
    return (
      <Badge variant="outline" className="gap-1">
        <XCircle className="size-3" />
        Revoked
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="gap-1">
      <Clock className="size-3" />
      Expired
    </Badge>
  )
}

interface ShareDialogProps {
  note: Note | undefined
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ShareDialog({ note, open, onOpenChange }: ShareDialogProps) {
  const noteId = note?.id
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const sharesQuery = useShares(open ? noteId : undefined)
  const createShare = useCreateShare(noteId ?? 0)
  const revokeShare = useRevokeShare(noteId ?? 0)
  const form = useForm<ShareValues>({
    resolver: zodResolver(shareSchema),
    defaultValues: { email: '' },
  })

  const shares = sharesQuery.data ?? []

  function close(nextOpen: boolean) {
    if (!nextOpen) {
      setFormError(null)
      setSuccess(null)
      form.reset()
    }
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
              <Share2 className="size-4" />
            </span>
            <div className="space-y-1">
              <DialogTitle>Share “{note?.title ?? 'note'}”</DialogTitle>
              <DialogDescription>
                Send a private, read-only link by email. Links expire after 7 days and can be revoked
                at any time.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          className="space-y-3"
          noValidate
          onSubmit={form.handleSubmit(async (values) => {
            if (!noteId) return
            setFormError(null)
            setSuccess(null)
            try {
              await createShare.mutateAsync(values.email)
              form.reset()
              setSuccess(`Link sent to ${values.email}.`)
            } catch (error) {
              setFormError(errorMessage(error))
            }
          })}
        >
          <div className="space-y-1.5">
            <Label htmlFor="share-email">Recipient email</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="share-email"
                type="email"
                autoComplete="off"
                placeholder="colleague@example.com"
                aria-invalid={Boolean(form.formState.errors.email)}
                {...form.register('email')}
              />
              <Button type="submit" disabled={createShare.isPending} className="h-10 shrink-0">
                <Send className="size-4" />
                {createShare.isPending ? 'Sending…' : 'Send link'}
              </Button>
            </div>
            {form.formState.errors.email && (
              <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
            )}
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/20 bg-destructive/8 px-3 py-2 text-xs text-destructive"
            >
              {formError}
            </p>
          )}
          {success && (
            <p className="rounded-lg border border-primary/20 bg-accent/70 px-3 py-2 text-xs font-medium text-accent-foreground">
              {success}
            </p>
          )}
        </form>

        <div className="space-y-2.5 border-t border-border/80 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
              Sharing history
            </h3>
            {shares.length > 0 && (
              <span className="text-xs text-muted-foreground">{shares.length} total</span>
            )}
          </div>

          {sharesQuery.isLoading && (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-14 w-full rounded-xl" />
            </div>
          )}

          {sharesQuery.isError && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/20 bg-destructive/8 px-3 py-2">
              <p className="text-xs text-destructive">{friendlyMessage(sharesQuery.error)}</p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => void sharesQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          )}

          {!sharesQuery.isLoading && !sharesQuery.isError && shares.length === 0 && (
            <p className="rounded-xl border border-dashed border-border bg-card/70 px-4 py-5 text-center text-sm text-muted-foreground">
              This note hasn’t been shared yet.
            </p>
          )}

          {shares.length > 0 && (
            <ul className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
              {shares.map((share) => (
                <li
                  key={share.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-card px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="flex items-center gap-1.5 truncate text-sm font-medium text-foreground">
                      <Mail className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate">{share.email}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Expires {formatDateTime(share.expires_at)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge share={share} />
                    {share.status === 'active' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2.5 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        disabled={revokeShare.isPending}
                        onClick={() => {
                          if (!noteId) return
                          setSuccess(null)
                          revokeShare.mutate(share.id, {
                            onError: (cause) => setFormError(errorMessage(cause)),
                          })
                        }}
                      >
                        Revoke
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
