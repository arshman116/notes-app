import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Highlight } from '../components/Highlight'
import {
  changeViewMode,
  consumeSearchFocusRequest,
  onQuickDraftRequest,
  onViewModeChange,
  readViewMode,
  requestQuickDraft,
  requestSearchFocus,
} from '../lib/ui-events'

describe('UI helpers', () => {
  it('highlights search matches without injecting HTML', () => {
    render(<Highlight text="Project notes" query="notes" />)
    const mark = screen.getByText('notes')
    expect(mark.tagName).toBe('MARK')
    expect(mark.parentElement?.textContent).toBe('Project notes')
  })

  it('persists and broadcasts the notes layout preference', () => {
    window.localStorage.setItem('noted:view-mode', 'list')
    expect(readViewMode()).toBe('list')

    const handler = vi.fn()
    const unsubscribe = onViewModeChange(handler)
    changeViewMode('grid')

    expect(window.localStorage.getItem('noted:view-mode')).toBe('grid')
    expect(handler).toHaveBeenCalledWith('grid')
    unsubscribe()
  })

  it('consumes a one-shot search focus request', () => {
    expect(consumeSearchFocusRequest()).toBe(false)
    requestSearchFocus()
    expect(consumeSearchFocusRequest()).toBe(true)
    expect(consumeSearchFocusRequest()).toBe(false)
  })

  it('broadcasts quick-draft requests without carrying navigation state', () => {
    const handler = vi.fn()
    const unsubscribe = onQuickDraftRequest(handler)

    requestQuickDraft()

    expect(handler).toHaveBeenCalledTimes(1)
    unsubscribe()
  })
})
