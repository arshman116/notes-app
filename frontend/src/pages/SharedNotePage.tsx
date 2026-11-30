import { useQuery } from '@tanstack/react-query'
import { Lock, NotebookPen } from 'lucide-react'
import { motion } from 'motion/react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { RichText } from '../components/RichText'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card, CardContent } from '../components/ui/card'
import { Skeleton } from '../components/ui/skeleton'
import { api } from '../lib/api'
import { TRANSITION_STANDARD } from '../lib/motion'

export function SharedNotePage() {
  const { token = '' } = useParams<{ token: string }>()
  const shared = useQuery({
    queryKey: ['shared', token],
    queryFn: () => api.sharedNote(token).then((response) => response.data),
    retry: false,
  })

  useEffect(() => {
    if (!shared.data?.title) return
    const previousTitle = document.title
    document.title = `${shared.data.title} — Noted`
    return () => {
      document.title = previousTitle
    }
  }, [shared.data?.title])

  return (
    <div className="ambient-canvas min-h-screen bg-background">
      <header className="glass-bar sticky top-0 z-20 border-b border-border/65">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-5">
          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight text-foreground">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <NotebookPen className="size-4" />
            </span>
            <span className="text-sm font-semibold">Noted</span>
          </Link>
          <Badge variant="outline" className="gap-1.5 text-[11px] font-medium">
            <Lock className="size-3" />
            Read-only
          </Badge>
        </div>
      </header>

      <main className="mx-auto max-w-[760px] px-5 py-10 sm:py-16">
        {shared.isPending && (
          <div className="paper-sheet space-y-5 rounded-2xl border border-border/60 px-6 py-8 sm:px-12 sm:py-12">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-10 w-3/4" />
            <div className="space-y-3 border-t border-border/60 pt-6">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-4/5" />
            </div>
          </div>
        )}

        {shared.isError && (
          <Card className="paper-sheet rounded-2xl">
            <CardContent className="space-y-4 p-8 text-center sm:p-10">
              <div className="neu-surface mx-auto flex size-12 items-center justify-center rounded-2xl border border-white/80 text-muted-foreground">
                <Lock className="size-5" />
              </div>
              <div className="space-y-1.5">
                <h1 className="text-xl font-semibold tracking-tight">This link isn’t available</h1>
                <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
                  It may have expired, been revoked by its author, or never existed.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link to="/login">Go to Noted</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {shared.data && (
          <motion.article
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={TRANSITION_STANDARD}
            className="paper-sheet rounded-2xl border border-border/75 px-6 py-9 sm:px-14 sm:py-14"
          >
            <div className="mb-4 h-1 w-10 rounded-full bg-primary/70" aria-hidden="true" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Shared note
            </p>
            <h1 className="mt-3 text-3xl font-semibold leading-[1.15] tracking-[-0.035em] text-foreground sm:text-[2.5rem]">
              {shared.data.title}
            </h1>
            <div className="mt-8 border-t border-border/70 pt-8">
              <RichText content={shared.data.content} className="max-w-[65ch]" />
            </div>
          </motion.article>
        )}
      </main>
    </div>
  )
}
