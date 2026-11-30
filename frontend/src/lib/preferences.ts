import type { UserPreferences } from './api'

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'system',
  accent: 'forest',
  font: 'inter',
  compact: false,
  view_mode: 'grid',
  sidebar_collapsed: false,
  reminders_enabled: false,
}

export function resolvedTheme(theme: UserPreferences['theme']): 'light' | 'dark' {
  if (theme !== 'system') return theme
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Apply persisted preferences to the document root once they are available. */
export function applyPreferences(preferences: UserPreferences): () => void {
  if (typeof document === 'undefined') return () => undefined
  const root = document.documentElement
  const update = () => {
    root.dataset.theme = resolvedTheme(preferences.theme)
  }

  root.dataset.accent = preferences.accent
  root.dataset.font = preferences.font
  root.dataset.compact = String(preferences.compact)
  root.dataset.sidebarCollapsed = String(preferences.sidebar_collapsed)
  update()

  if (preferences.theme !== 'system' || typeof window === 'undefined') {
    return () => undefined
  }

  const media = window.matchMedia('(prefers-color-scheme: dark)')
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}
