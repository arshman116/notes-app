import {
  Archive,
  Bell,
  CalendarDays,
  ChevronRight,
  Clock3,
  FileText,
  Layers3,
  Leaf,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  PanelLeft,
  PanelLeftClose,
  Pin,
  Plus,
  Search,
  Settings,
  Sparkles,
  SquarePen,
  Star,
  Sun,
  X,
  Zap,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { SPRING_SOFT, TRANSITION_FAST } from '../lib/motion'
import { DEFAULT_PREFERENCES, applyPreferences } from '../lib/preferences'
import {
  useCreateDailyNote,
  useNotes,
  usePreferences,
  useTags,
  useUpdatePreferences,
} from '../lib/queries'
import { getTagTone } from '../lib/tags'
import { onQuickDraftRequest, requestQuickDraft } from '../lib/ui-events'
import { cn } from '../lib/utils'
import { QuickDraftDialog } from './QuickDraftDialog'
import { ReminderNotifications } from './ReminderNotifications'
import { Button } from './ui/button'
import { Skeleton } from './ui/skeleton'

const CommandPalette = lazy(() =>
  import('./CommandPalette').then((module) => ({ default: module.CommandPalette })),
)

export function AppSkeleton() {
  return (
    <div className="ambient-canvas flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-xs space-y-4 text-center">
        <Skeleton className="mx-auto size-11 rounded-xl" />
        <Skeleton className="mx-auto h-4 w-32" />
        <Skeleton className="mx-auto h-3 w-48" />
      </div>
    </div>
  )
}

function userInitials(name: string | undefined): string {
  if (!name) return 'N'
  const parts = name.trim().split(/\s+/u)
  if (parts.length === 1) return parts[0]?.slice(0, 2).toUpperCase() ?? 'N'
  return `${parts[0]?.[0] ?? ''}${parts[parts.length - 1]?.[0] ?? ''}`.toUpperCase()
}

interface SidebarContentProps {
  onNavigate?: () => void
  onOpenPalette?: () => void
  idPrefix: string
  collapsed?: boolean
}

function SidebarContent({
  onNavigate,
  idPrefix,
  collapsed = false,
  allNotesCount,
  favouriteCount,
  reminderCount,
}: Omit<SidebarContentProps, 'onOpenPalette'> & {
  allNotesCount?: number | undefined
  favouriteCount?: number | undefined
  reminderCount?: number | undefined
}) {
  const { user, logout } = useAuth()
  const tagsQuery = useTags()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const updatePreferences = useUpdatePreferences()
  const dailyNote = useCreateDailyNote()

  const path = location.pathname
  const activeTag = path === '/' ? (searchParams.get('tag') ?? '') : ''
  const isAllNotes = path === '/' && activeTag === ''
  const tags = tagsQuery.data ?? []

  function toggleCollapse() {
    void updatePreferences.mutate({ sidebar_collapsed: !collapsed })
  }

  return (
    <div className={cn('flex h-full flex-col justify-between gap-3 text-[var(--sidebar-foreground)]', collapsed ? 'p-2.5' : 'p-4')}>
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        <div
          className={cn(
            'flex items-center pt-0.5',
            collapsed ? 'justify-center' : 'justify-between px-0.5',
          )}
        >
          <Link
            to="/"
            onClick={onNavigate}
            title={collapsed ? 'Noted — all notes' : undefined}
            aria-label={collapsed ? 'Noted — all notes' : undefined}
            className="group flex items-center gap-2.5 font-semibold tracking-tight text-white"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4AA074] to-[#2D654A] text-white ring-1 ring-[#8BC9A5]/35 shadow-[0_6px_16px_-4px_rgba(12,24,18,0.6)] transition-transform duration-200 group-hover:scale-[1.03]">
              <Leaf className="size-4" />
            </span>
            {!collapsed && (
              <div className="flex flex-col leading-none">
                <span className="font-[family-name:var(--font-display)] text-[17px] font-bold tracking-[-0.025em] text-white">
                  Noted
                </span>
                <span className="mt-0.5 text-[10.5px] font-medium text-[#8BC9A5]/80">
                  Think. Write. Organize.
                </span>
              </div>
            )}
          </Link>
          {!collapsed && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 shrink-0 rounded-lg text-[#98A89E] hover:bg-white/10 hover:text-white"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              onClick={toggleCollapse}
            >
              <PanelLeftClose className="size-3.5" />
            </Button>
          )}
        </div>

        {!collapsed && (
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.045] px-3 py-2 text-xs font-medium text-[#DCE5DF]">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-[#397A5B]/35 text-[#8BC9A5]">
              <Sparkles className="size-3" />
            </span>
            <span className="truncate">Personal Workspace</span>
          </div>
        )}

        <Button
          asChild
          size="default"
          title={collapsed ? 'New Note' : undefined}
          className={cn(
            'h-10 w-full rounded-full bg-gradient-to-r from-[#45926C] to-[#347254] text-white ring-1 ring-[#8BC9A5]/30 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.5)] transition-all duration-150 hover:from-[#397A5B] hover:to-[#2D654A]',
            collapsed ? 'justify-center px-0' : 'justify-between px-4',
          )}
        >
          <Link to="/notes/new" onClick={onNavigate} aria-label={collapsed ? 'New Note' : undefined}>
            <span className="flex items-center gap-2">
              <Plus className="size-4 text-[#E7F3EC]" />
              {!collapsed && <span>New Note</span>}
            </span>
            {!collapsed && <ChevronRight className="size-4 text-[#E7F3EC]/75" />}
          </Link>
        </Button>

        <nav
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-0.5"
          aria-label="Main navigation"
        >
          <div className="space-y-0.5">
            <NavItem
              to="/"
              active={isAllNotes}
              layoutId={`${idPrefix}-nav-pill`}
              onClick={onNavigate}
              icon={<FileText className="size-4 shrink-0" />}
              label="All Notes"
              badge={allNotesCount}
              collapsed={collapsed}
            />
            <button
              type="button"
              title={collapsed ? 'Quick Draft' : undefined}
              aria-label={collapsed ? 'Quick Draft' : undefined}
              onClick={() => {
                onNavigate?.()
                // Let the mobile drawer begin closing before the dialog takes focus.
                window.requestAnimationFrame(() => requestQuickDraft())
              }}
              className={cn(
                'flex min-h-9 w-full items-center rounded-xl text-[13.5px] font-medium text-[#B8C6BD] transition-all duration-150 hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8BC9A5]/60',
                collapsed ? 'justify-center px-0' : 'gap-2.5 px-3 py-1.5',
              )}
            >
              <Zap className="size-4 shrink-0 text-[#8BC9A5]/85" />
              {!collapsed && <span className="truncate">Quick Draft</span>}
            </button>
            <NavItem
              to="/recent"
              active={path === '/recent'}
              layoutId={`${idPrefix}-nav-pill`}
              onClick={onNavigate}
              icon={<Clock3 className="size-4 shrink-0" />}
              label="Recent"
              collapsed={collapsed}
            />
            <NavItem
              to="/favourites"
              active={path === '/favourites'}
              layoutId={`${idPrefix}-nav-pill`}
              onClick={onNavigate}
              icon={<Star className="size-4 shrink-0" />}
              label="Favourites"
              badge={favouriteCount}
              collapsed={collapsed}
            />
            <NavItem
              to="/pinned"
              active={path === '/pinned'}
              layoutId={`${idPrefix}-nav-pill`}
              onClick={onNavigate}
              icon={<Pin className="size-4 shrink-0" />}
              label="Pinned"
              collapsed={collapsed}
            />
            <NavItem
              to="/archived"
              active={path === '/archived'}
              layoutId={`${idPrefix}-nav-pill`}
              onClick={onNavigate}
              icon={<Archive className="size-4 shrink-0" />}
              label="Archived"
              collapsed={collapsed}
            />
            <NavItem
              to="/reminders"
              active={path === '/reminders'}
              layoutId={`${idPrefix}-nav-pill`}
              onClick={onNavigate}
              icon={<Bell className="size-4 shrink-0" />}
              label="Reminders"
              badge={reminderCount}
              collapsed={collapsed}
            />
          </div>

          <div className="space-y-0.5">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[11px] font-medium tracking-[0.04em] text-[#98A89E]/75">
                Organize
              </p>
            )}
            <NavItem
              to="/types"
              active={path.startsWith('/types')}
              layoutId={`${idPrefix}-nav-pill`}
              onClick={onNavigate}
              icon={<Layers3 className="size-4 shrink-0" />}
              label="Note Types"
              collapsed={collapsed}
            />

            {tags.length > 0 && (
              <div className="space-y-0.5 pt-1">
                <div
                  className={cn(
                    'flex items-center justify-between',
                    collapsed ? 'justify-center' : 'px-2.5 pb-1',
                  )}
                >
                  {!collapsed && (
                    <>
                      <p className="text-[11px] font-medium tracking-[0.04em] text-[#98A89E]/75">
                        Tags
                      </p>
                      {activeTag !== '' && (
                        <Link
                          to="/"
                          onClick={onNavigate}
                          className="text-[11px] font-medium text-[#8BC9A5] hover:underline"
                        >
                          Reset
                        </Link>
                      )}
                    </>
                  )}
                </div>
                <div className="space-y-0.5">
                  {tags.map((tagName) => {
                    const isTagActive = activeTag === tagName
                    const target = isTagActive ? '/' : `/?tag=${encodeURIComponent(tagName)}`
                    const tone = getTagTone(tagName)
                    return (
                      <NavItem
                        key={tagName}
                        to={target}
                        active={isTagActive}
                        layoutId={`${idPrefix}-nav-pill`}
                        onClick={onNavigate}
                        icon={
                          <span
                            aria-hidden="true"
                            className={cn(
                              'size-2 shrink-0 rounded-full transition-transform',
                              tone.dot,
                              isTagActive && 'scale-125 ring-2 ring-[#8BC9A5]/40',
                            )}
                          />
                        }
                        label={tagName}
                        collapsed={collapsed}
                      />
                    )
                  })}
                </div>
              </div>
            )}

            <div className="space-y-0.5 pt-1">
              <NavItem
                to="/calendar"
                active={path === '/calendar'}
                layoutId={`${idPrefix}-nav-pill`}
                onClick={onNavigate}
                icon={<CalendarDays className="size-4 shrink-0" />}
                label="Calendar"
                collapsed={collapsed}
              />
              <button
                type="button"
                title={collapsed ? 'Daily note' : undefined}
                aria-label={collapsed ? 'Daily note' : undefined}
                onClick={() => {
                  onNavigate?.()
                  void dailyNote
                    .mutateAsync()
                    .then((response) => navigate(`/notes/${response.data.id}`))
                    .catch(() => undefined)
                }}
                className={cn(
                  'flex min-h-9 w-full items-center rounded-xl text-[13.5px] font-medium text-[#B8C6BD] transition-all duration-150 hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8BC9A5]/60',
                  collapsed ? 'justify-center px-0' : 'gap-2.5 px-3 py-1.5',
                )}
              >
                <SquarePen className="size-4 shrink-0 text-[#98A89E]" />
                {!collapsed && <span className="truncate">Daily notes</span>}
              </button>
            </div>
          </div>
        </nav>
      </div>

      <div className="space-y-1.5">
        <div
          className={cn(
            'rounded-xl border border-white/10 bg-white/[0.05] backdrop-blur-sm',
            collapsed ? 'p-2' : 'p-2.5',
          )}
        >
          <div className={cn('flex items-center', collapsed ? 'justify-center' : 'gap-2.5')}>
            <div
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#4AA074] to-[#244D39] text-xs font-semibold text-[#E7F3EC] ring-1 ring-[#8BC9A5]/30"
            >
              {userInitials(user?.name)}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
                <p className="truncate text-[11px] text-[#98A89E]">{user?.email}</p>
              </div>
            )}
            <div className={cn('flex items-center', collapsed ? 'flex-col gap-1' : 'gap-0.5')}>
              <Button
                asChild
                variant="ghost"
                size="icon"
                className="size-7 shrink-0 rounded-lg text-[#98A89E] hover:bg-white/10 hover:text-white"
                aria-label="Settings"
                title="Settings"
              >
                <Link to="/settings" onClick={onNavigate}>
                  <Settings className="size-3.5" />
                </Link>
              </Button>
              {collapsed && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-7 shrink-0 rounded-lg text-[#98A89E] hover:bg-white/10 hover:text-white"
                  aria-label="Expand sidebar"
                  title="Expand sidebar"
                  onClick={toggleCollapse}
                >
                  <PanelLeft className="size-3.5" />
                </Button>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          aria-label="Sign out"
          title={collapsed ? 'Sign out' : undefined}
          className={cn(
            'flex w-full items-center rounded-xl text-xs font-medium text-[#98A89E] transition-colors hover:bg-red-500/12 hover:text-red-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8BC9A5]/60',
            collapsed ? 'justify-center py-2' : 'gap-2 px-3 py-1.5',
          )}
        >
          <LogOut className="size-3.5 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  )
}

interface NavItemProps {
  to: string
  active: boolean
  layoutId: string
  icon: React.ReactNode
  label: string
  badge?: number | undefined
  collapsed?: boolean
  onClick?: (() => void) | undefined
}

function NavItem({
  to,
  active,
  layoutId,
  icon,
  label,
  badge,
  collapsed = false,
  onClick,
}: NavItemProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      aria-label={collapsed ? label : undefined}
      title={collapsed ? label : undefined}
      className={cn(
        'relative flex min-h-9 items-center rounded-xl text-[13.5px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8BC9A5]/60',
        collapsed ? 'justify-center px-0' : 'gap-2.5 px-3 py-1.5',
        active ? 'text-white' : 'text-[#B8C6BD] hover:bg-white/[0.07] hover:text-white',
      )}
    >
      {active && (
        <motion.span
          layoutId={layoutId}
          transition={SPRING_SOFT}
          className="absolute inset-0 rounded-xl border border-[#8BC9A5]/20 bg-[#8BC9A5]/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
          aria-hidden="true"
        />
      )}
      <span
        className={cn(
          'relative z-10 flex items-center truncate',
          collapsed ? 'w-auto' : 'w-full gap-2.5',
          active ? 'font-semibold text-white' : '',
        )}
      >
        <span className={cn('shrink-0 transition-colors', active ? 'text-[#8BC9A5]' : 'text-[#98A89E]')}>
          {icon}
        </span>
        <span className={cn('flex-1 truncate', collapsed && 'sr-only')}>{label}</span>
        {!collapsed && badge !== undefined && badge > 0 && (
          <span
            className={cn(
              'ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
              active ? 'bg-[#8BC9A5]/25 text-[#E7F3EC]' : 'bg-white/[0.08] text-[#98A89E]',
            )}
          >
            {badge}
          </span>
        )}
      </span>
    </Link>
  )
}

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [paletteMounted, setPaletteMounted] = useState(false)
  const [quickDraftOpen, setQuickDraftOpen] = useState(false)
  const closeDrawerRef = useRef<HTMLButtonElement>(null)
  const location = useLocation()
  const { user } = useAuth()
  const preferences = usePreferences()
  const updatePreferences = useUpdatePreferences()
  const collapsed = preferences.data?.sidebar_collapsed ?? false
  const currentTheme = preferences.data?.theme ?? 'light'

  const allNotesQuery = useNotes({ perPage: 1 })
  const favNotesQuery = useNotes({ favourite: true, perPage: 1 })
  const remNotesQuery = useNotes({ reminder: 'upcoming', perPage: 1 })
  const allNotesCount = allNotesQuery.data?.meta.total
  const favouriteCount = favNotesQuery.data?.meta.total
  const reminderCount = remNotesQuery.data?.meta.total

  useEffect(() => {
    const cleanup = applyPreferences(preferences.data ?? DEFAULT_PREFERENCES)
    return cleanup
  }, [preferences.data])

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname, location.search])

  // Quick draft is a dialog, not a route. Palette and sidebar actions both
  // request it through the same event so no navigation state is touched.
  useEffect(() => onQuickDraftRequest(() => setQuickDraftOpen(true)), [])

  // Mount the lazy palette only after first use, then keep it mounted so its
  // closing animation can finish.
  useEffect(() => {
    if (paletteOpen) setPaletteMounted(true)
  }, [paletteOpen])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen(true)
        return
      }
      if (mobileOpen && event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileOpen])

  useEffect(() => {
    if (!mobileOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeDrawerRef.current?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [mobileOpen])

  return (
    <div className="ambient-canvas flex min-h-screen flex-col bg-background md:flex-row">
      {/* Desktop & Laptop Aurora Dark Sidebar */}
      <aside
        className={cn(
          'aurora-sidebar hidden shrink-0 border-r border-[var(--sidebar-border)] transition-[width] duration-200 md:sticky md:top-0 md:block md:h-screen',
          collapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        <SidebarContent
          idPrefix="desktop"
          collapsed={collapsed}
          allNotesCount={allNotesCount}
          favouriteCount={favouriteCount}
          reminderCount={reminderCount}
        />
      </aside>

      {/* Mobile & Small Tablet Glassmorphic Header */}
      <header className="glass-bar sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/80 px-4 md:hidden">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10 rounded-xl"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <NotebookPen className="size-4" />
            </span>
            <span className="font-[family-name:var(--font-display)] text-sm font-semibold">Noted</span>
          </Link>
        </div>

        <Button asChild size="sm" className="h-9 rounded-lg px-3 shadow-xs">
          <Link to="/notes/new">
            <Plus className="size-4" />
            New Note
          </Link>
        </Button>
      </header>

      {/* Mobile Slide-Over Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION_FAST}
              className="glass-overlay fixed inset-0"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={SPRING_SOFT}
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              className="aurora-sidebar fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-[var(--sidebar-border)] shadow-2xl"
            >
              <div className="flex items-center justify-end px-3 pt-3">
                <Button
                  ref={closeDrawerRef}
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-9 rounded-lg text-[#98A89E] hover:bg-white/10 hover:text-white"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileOpen(false)}
                >
                  <X className="size-4" />
                </Button>
              </div>
              <div className="min-h-0 flex-1">
                <SidebarContent
                  idPrefix="mobile"
                  allNotesCount={allNotesCount}
                  favouriteCount={favouriteCount}
                  reminderCount={reminderCount}
                  onNavigate={() => setMobileOpen(false)}
                />
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Canvas */}
      <main className="min-w-0 flex-1">
        {/* Desktop Top Global Bar */}
        <div className="glass-bar sticky top-0 z-20 hidden border-b border-border/75 md:block">
          <div className="flex h-14 w-full items-center justify-between gap-4 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="flex h-9 w-full max-w-2xl items-center justify-between rounded-full border border-border bg-card/90 px-3.5 text-sm text-muted-foreground shadow-2xs transition-all hover:border-primary/35 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex items-center gap-2">
                <Search className="size-3.5 text-muted-foreground" />
                <span>Search notes, tags...</span>
              </span>
              <kbd className="rounded-md bg-surface-soft px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                Ctrl K
              </kbd>
            </button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-9 rounded-full"
                aria-label={currentTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                onClick={() =>
                  void updatePreferences.mutate({
                    theme: currentTheme === 'dark' ? 'light' : 'dark',
                  })
                }
              >
                {currentTheme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
              </Button>
              <Button
                asChild
                variant="outline"
                size="icon"
                className="relative size-9 rounded-full"
                aria-label="View upcoming reminders"
              >
                <Link to="/reminders">
                  <Bell className="size-4" />
                  {reminderCount !== undefined && reminderCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-white">
                      {reminderCount > 9 ? '9+' : reminderCount}
                    </span>
                  )}
                </Link>
              </Button>
              <Link
                to="/settings"
                title={user?.name ?? 'Account settings'}
                aria-label="Account settings"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#4AA074] to-[#244D39] text-xs font-semibold text-[#E7F3EC] ring-2 ring-border shadow-xs transition-transform hover:scale-105"
              >
                {userInitials(user?.name)}
              </Link>
            </div>
          </div>
        </div>

        <div className="noted-content w-full px-4 py-5 sm:px-6 lg:px-6 lg:py-7">
          <Outlet />
        </div>
      </main>

      <ReminderNotifications />
      <QuickDraftDialog open={quickDraftOpen} onOpenChange={setQuickDraftOpen} />

      {paletteMounted && (
        <Suspense fallback={null}>
          <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
        </Suspense>
      )}
    </div>
  )
}
