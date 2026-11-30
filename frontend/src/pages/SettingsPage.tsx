import {
  BellRing,
  Check,
  LayoutGrid,
  LoaderCircle,
  Monitor,
  Moon,
  Settings2,
  Sun,
  Type,
} from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { friendlyMessage, type UserPreferences } from '../lib/api'
import { EASE_EDITORIAL } from '../lib/motion'
import { usePreferences, useUpdatePreferences } from '../lib/queries'
import { changeViewMode } from '../lib/ui-events'
import { cn } from '../lib/utils'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card, CardContent } from '../components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select'
import { Skeleton } from '../components/ui/skeleton'
import { Switch } from '../components/ui/switch'

function SettingRow({
  label,
  description,
  control,
}: {
  label: string
  description: string
  control: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 py-3.5 last:border-b-0">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="rounded-2xl border-border/75 bg-card/85">
      <CardContent className="p-5 sm:p-6">
        <h2 className="mb-1 text-sm font-semibold text-foreground">{title}</h2>
        {children}
      </CardContent>
    </Card>
  )
}

export function SettingsPage() {
  const preferences = usePreferences()
  const update = useUpdatePreferences()
  const values = preferences.data
  const saving = update.isPending

  function patch(changes: Partial<UserPreferences>) {
    void update.mutate(changes)
    if (changes.view_mode) changeViewMode(changes.view_mode)
  }

  if (preferences.isPending) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  if (preferences.isError || !values) {
    return (
      <div className="mx-auto max-w-xl">
        <Card className="rounded-2xl">
          <CardContent className="space-y-4 p-6">
            <p role="alert" className="text-sm text-destructive">
              {friendlyMessage(preferences.error)}
            </p>
            <Button variant="outline" onClick={() => void preferences.refetch()}>
              Try again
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
      transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
      className="mx-auto max-w-3xl space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.11em] text-muted-foreground">
            <Settings2 className="size-3.5 text-primary" /> Account
          </div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.03em] text-foreground">
            Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Make Noted feel like yours. Preferences are saved to your account.
          </p>
        </div>
        <Badge variant={saving ? 'secondary' : 'soft'} className="gap-1">
          {saving ? <LoaderCircle className="size-3 animate-spin" /> : <Check className="size-3" />}
          {saving ? 'Saving…' : 'Saved'}
        </Badge>
      </div>

      <Section title="Appearance">
        <SettingRow
          label="Theme"
          description="Choose a light, dark, or system-matched workspace."
          control={
            <div className="neu-inset flex items-center gap-1 rounded-xl p-1" role="group" aria-label="Theme">
              {(
                [
                  { key: 'light', label: 'Light', icon: Sun },
                  { key: 'dark', label: 'Dark', icon: Moon },
                  { key: 'system', label: 'System', icon: Monitor },
                ] as const
              ).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  aria-label={`${label} theme`}
                  aria-pressed={values.theme === key}
                  onClick={() => patch({ theme: key })}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    values.theme === key
                      ? 'neu-pill-active text-primary'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="size-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          }
        />
        <SettingRow
          label="Accent colour"
          description="A restrained accent for actions, highlights and active states."
          control={
            <div className="w-40">
              <Select
                value={values.accent}
                onValueChange={(accent) => patch({ accent: accent as UserPreferences['accent'] })}
              >
                <SelectTrigger aria-label="Accent colour" className="h-9 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="forest">Forest</SelectItem>
                  <SelectItem value="sage">Sage</SelectItem>
                  <SelectItem value="sky">Sky</SelectItem>
                  <SelectItem value="amber">Amber</SelectItem>
                  <SelectItem value="violet">Violet</SelectItem>
                  <SelectItem value="rose">Rose</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        />
        <SettingRow
          label="Font"
          description="Use the default interface font, a serif reading font, or mono."
          control={
            <div className="w-40">
              <Select
                value={values.font}
                onValueChange={(font) => patch({ font: font as UserPreferences['font'] })}
              >
                <SelectTrigger aria-label="Font preference" className="h-9 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="inter">Inter</SelectItem>
                  <SelectItem value="serif">Editorial serif</SelectItem>
                  <SelectItem value="mono">Monospace</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        />
      </Section>

      <Section title="Workspace density">
        <SettingRow
          label="Compact mode"
          description="Tighten card and page spacing for more notes on screen."
          control={
            <Switch
              checked={values.compact}
              onCheckedChange={(compact) => patch({ compact })}
              aria-label="Compact mode"
            />
          }
        />
        <SettingRow
          label="Default layout"
          description="Choose the grid or list view used across your notebooks."
          control={
            <div className="neu-inset flex items-center gap-1 rounded-xl p-1" role="group" aria-label="Default layout">
              {(
                [
                  { key: 'grid', label: 'Grid', icon: LayoutGrid },
                  { key: 'list', label: 'List', icon: Type },
                ] as const
              ).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  aria-label={`${label} layout`}
                  aria-pressed={values.view_mode === key}
                  onClick={() => patch({ view_mode: key })}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    values.view_mode === key
                      ? 'neu-pill-active text-primary'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  <Icon className="size-3.5" />
                  {label}
                </button>
              ))}
            </div>
          }
        />
        <SettingRow
          label="Collapse sidebar"
          description="Keep more room for writing by showing only navigation icons."
          control={
            <Switch
              checked={values.sidebar_collapsed}
              onCheckedChange={(sidebar_collapsed) => patch({ sidebar_collapsed })}
              aria-label="Collapse sidebar"
            />
          }
        />
      </Section>

      <Section title="Reminders">
        <SettingRow
          label="Desktop notifications"
          description="Show a system notification when a note reminder is due. In-app alerts work either way."
          control={
            <Switch
              checked={values.reminders_enabled}
              onCheckedChange={async (enabled) => {
                if (
                  enabled &&
                  typeof Notification !== 'undefined' &&
                  Notification.permission === 'default'
                ) {
                  await Notification.requestPermission()
                }
                patch({ reminders_enabled: enabled })
              }}
              aria-label="Desktop reminder notifications"
            />
          }
        />
        <p className="flex items-center gap-2 pt-2 text-[11px] text-muted-foreground">
          <BellRing className="size-3.5" />
          Set a date and time on any note to add it to Upcoming reminders.
        </p>
      </Section>

      {update.isError && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {friendlyMessage(update.error)}
        </p>
      )}
    </motion.div>
  )
}
