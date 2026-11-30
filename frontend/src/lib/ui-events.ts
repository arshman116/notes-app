export type ViewMode = 'grid' | 'list'

const VIEW_MODE_STORAGE_KEY = 'noted:view-mode'
const SEARCH_FOCUS_EVENT = 'noted:focus-search'
const VIEW_MODE_EVENT = 'noted:view-mode'
const QUICK_DRAFT_EVENT = 'noted:open-quick-draft'
const SEARCH_FOCUS_REQUEST_KEY = 'noted:focus-search-requested'

export function readViewMode(): ViewMode {
  try {
    return window.localStorage.getItem(VIEW_MODE_STORAGE_KEY) === 'list' ? 'list' : 'grid'
  } catch {
    return 'grid'
  }
}

export function requestSearchFocus(): void {
  try {
    window.sessionStorage.setItem(SEARCH_FOCUS_REQUEST_KEY, '1')
  } catch {
    // Storage can be unavailable in private browsing; the event still works.
  }
  window.dispatchEvent(new Event(SEARCH_FOCUS_EVENT))
}

export function consumeSearchFocusRequest(): boolean {
  try {
    if (window.sessionStorage.getItem(SEARCH_FOCUS_REQUEST_KEY) !== '1') return false
    window.sessionStorage.removeItem(SEARCH_FOCUS_REQUEST_KEY)
    return true
  } catch {
    return false
  }
}

export function onSearchFocus(handler: () => void): () => void {
  window.addEventListener(SEARCH_FOCUS_EVENT, handler)
  return () => window.removeEventListener(SEARCH_FOCUS_EVENT, handler)
}

export function changeViewMode(mode: ViewMode): void {
  try {
    window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode)
  } catch {
    // Ignore storage failures; the in-memory state still updates.
  }
  window.dispatchEvent(new CustomEvent<ViewMode>(VIEW_MODE_EVENT, { detail: mode }))
}

export function onViewModeChange(handler: (mode: ViewMode) => void): () => void {
  const listener = (event: Event) => {
    handler((event as CustomEvent<ViewMode>).detail)
  }
  window.addEventListener(VIEW_MODE_EVENT, listener)
  return () => window.removeEventListener(VIEW_MODE_EVENT, listener)
}

/** Ask the app shell to open the compact quick-draft dialog (no navigation). */
export function requestQuickDraft(): void {
  window.dispatchEvent(new Event(QUICK_DRAFT_EVENT))
}

export function onQuickDraftRequest(handler: () => void): () => void {
  window.addEventListener(QUICK_DRAFT_EVENT, handler)
  return () => window.removeEventListener(QUICK_DRAFT_EVENT, handler)
}

