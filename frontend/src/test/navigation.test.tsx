import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppShell } from '../components/AppShell'
import { api, type Note } from '../lib/api'
import { AuthProvider } from '../lib/auth'
import { useNotes } from '../lib/queries'
import { Dashboard } from '../pages/Dashboard'

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>()
  return {
    ...actual,
    api: {
      ...actual.api,
      bootstrap: vi.fn().mockResolvedValue(undefined),
      me: vi.fn(),
      tags: vi.fn(),
      notes: vi.fn(),
      createNote: vi.fn(),
      preferences: vi.fn().mockResolvedValue({
        data: {
          theme: 'system',
          accent: 'forest',
          font: 'inter',
          compact: false,
          view_mode: 'grid',
          sidebar_collapsed: false,
          reminders_enabled: false,
        },
      }),
    },
  }
})

const savedNote: Note = {
  id: 42,
  title: 'Launch idea',
  content: { type: 'doc', content: [{ type: 'paragraph' }] },
  content_text: 'First line\nSecond line',
  tags: [],
  type: 'general',
  is_pinned: false,
  is_favourite: false,
  is_archived: false,
  reminder_at: null,
  template_key: null,
  daily_date: null,
  last_accessed_at: null,
  checklist_total: 0,
  checklist_completed: 0,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

function LocationProbe({ withNotes = false }: { withNotes?: boolean }) {
  const { pathname } = useLocation()
  if (withNotes) useNotes({ search: '', tag: '', page: 1 })
  return <div data-testid="location">{pathname}</div>
}

function renderShell(initialPath = '/', indexElement: ReactNode = <LocationProbe withNotes />) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })

  return render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/" element={<AppShell />}>
              <Route index element={indexElement} />
              <Route path="notes/new" element={<LocationProbe />} />
              <Route path="notes/:id" element={<LocationProbe />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('New Note and Quick Draft navigation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.me).mockResolvedValue({
      data: { id: 1, name: 'Demo User', email: 'demo@example.com' },
    })
    vi.mocked(api.tags).mockResolvedValue({ data: [] })
    vi.mocked(api.notes).mockResolvedValue({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 12, total: 0 },
    })
    vi.mocked(api.createNote).mockResolvedValue({ data: savedNote })
  })

  it('New Note navigates to the full editor route', async () => {
    renderShell('/')
    await waitFor(() => expect(screen.getByText('Demo User')).toBeInTheDocument())

    const [newNoteLink] = screen.getAllByRole('link', { name: /new note/i })
    expect(newNoteLink).toBeDefined()
    fireEvent.click(newNoteLink!)

    expect(screen.getByTestId('location')).toHaveTextContent('/notes/new')
  })

  it('organizes sidebar navigation into focused sections', async () => {
    renderShell('/')
    await waitFor(() => expect(screen.getByText('Demo User')).toBeInTheDocument())

    for (const label of ['Recent', 'Favourites', 'Pinned', 'Reminders', 'Archived']) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
    }
    for (const label of ['Note Types', 'Calendar', 'Settings']) {
      expect(screen.getByRole('link', { name: label })).toBeInTheDocument()
    }
  })

  it('Quick Draft opens a dialog without leaving the notes list', async () => {
    renderShell('/')
    await waitFor(() => expect(screen.getByText('Demo User')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Quick Draft' }))

    expect(await screen.findByRole('dialog', { name: /quick draft/i })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/')
    expect(api.createNote).not.toHaveBeenCalled()
  })

  it('Dashboard quick draft opens the same non-navigating dialog', async () => {
    renderShell('/', (
      <>
        <LocationProbe />
        <Dashboard />
      </>
    ))
    await waitFor(() => expect(screen.getByText('Demo User')).toBeInTheDocument())

    const [sidebarButton, dashboardButton] = screen.getAllByRole('button', {
      name: 'Quick Draft',
    })
    expect(sidebarButton).toBeDefined()
    expect(dashboardButton).toBeDefined()
    fireEvent.click(dashboardButton!)

    expect(await screen.findByRole('dialog', { name: /quick draft/i })).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/')
  })

  it('saves a quick draft with the notes API and offers the full editor', async () => {
    renderShell('/')
    await waitFor(() => expect(screen.getByText('Demo User')).toBeInTheDocument())

    fireEvent.click(screen.getByRole('button', { name: 'Quick Draft' }))
    const dialog = await screen.findByRole('dialog', { name: /quick draft/i })

    fireEvent.change(within(dialog).getByLabelText('Title'), {
      target: { value: 'Launch idea' },
    })
    fireEvent.change(within(dialog).getByLabelText('Content'), {
      target: { value: 'First line\nSecond line' },
    })
    fireEvent.click(within(dialog).getByRole('button', { name: /save draft/i }))

    expect(await within(dialog).findByText('Draft saved')).toBeInTheDocument()
    expect(api.createNote).toHaveBeenCalledTimes(1)
    expect(api.createNote).toHaveBeenCalledWith({
      title: 'Launch idea',
      content: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: 'First line Second line' }],
          },
        ],
      },
      content_text: 'First line\nSecond line',
      tags: [],
      type: 'general',
    })
    await waitFor(() =>
      expect(vi.mocked(api.notes).mock.calls.length).toBeGreaterThanOrEqual(2),
    )
    expect(screen.getByTestId('location')).toHaveTextContent('/')

    fireEvent.click(within(dialog).getByRole('button', { name: /open full editor/i }))

    expect(screen.getByTestId('location')).toHaveTextContent('/notes/42')
  })
})
