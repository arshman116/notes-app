import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NoteCard } from '../components/NoteCard'
import { NoteLinkDialog } from '../components/NoteLinkDialog'
import { NoteTypePicker } from '../components/NoteTypePicker'
import { RelatedNotes } from '../components/RelatedNotes'
import { ReminderNotifications } from '../components/ReminderNotifications'
import { api } from '../lib/api'
import { NOTE_TEMPLATES, NOTE_TYPES } from '../lib/notebook'
import { CalendarPage } from '../pages/CalendarPage'
import { SettingsPage } from '../pages/SettingsPage'
import { makeNote, notesEnvelope } from './fixtures'

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>()
  return {
    ...actual,
    api: {
      ...actual.api,
      noteTypes: vi.fn(),
      templates: vi.fn(),
      preferences: vi.fn(),
      updatePreferences: vi.fn(),
      notes: vi.fn(),
      relatedNotes: vi.fn(),
      createNoteLink: vi.fn(),
      deleteNoteLink: vi.fn(),
      saveNote: vi.fn(),
      archiveNote: vi.fn(),
      restoreNote: vi.fn(),
    },
  }
})

const DEFAULT_PREFS = {
  theme: 'system' as const,
  accent: 'forest' as const,
  font: 'inter' as const,
  compact: false,
  view_mode: 'grid' as const,
  sidebar_collapsed: false,
  reminders_enabled: false,
}

function renderWithProviders(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('expansion UI', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.noteTypes).mockResolvedValue({ data: NOTE_TYPES })
    vi.mocked(api.templates).mockResolvedValue({ data: NOTE_TEMPLATES })
    vi.mocked(api.preferences).mockResolvedValue({ data: DEFAULT_PREFS })
    vi.mocked(api.updatePreferences).mockResolvedValue({ data: DEFAULT_PREFS })
    vi.mocked(api.notes).mockResolvedValue(notesEnvelope([]))
    vi.mocked(api.relatedNotes).mockResolvedValue({ data: [] })
    vi.mocked(api.createNoteLink).mockResolvedValue({ data: makeNote() })
    vi.mocked(api.deleteNoteLink).mockResolvedValue(undefined)
    window.localStorage.removeItem('noted:notified-reminders')
  })

  it('renders note type, checklist progress, pin and favourite state on a card', () => {
    const note = makeNote({
      id: 12,
      title: 'Release checklist',
      type: 'todo',
      checklist_total: 3,
      checklist_completed: 2,
      is_pinned: true,
      is_favourite: true,
      tags: ['work'],
    })

    renderWithProviders(
      <NoteCard
        note={note}
        view="grid"
        onTagClick={vi.fn()}
        onShare={vi.fn()}
        onDelete={vi.fn()}
      />,
    )

    expect(screen.getByText('Release checklist')).toBeInTheDocument()
    expect(screen.getByText('2/3')).toBeInTheDocument()
    expect(document.querySelector('[data-note-type="todo"]')).not.toBeNull()
    expect(screen.getByLabelText('Pinned')).toBeInTheDocument()
    expect(screen.getByLabelText('Favourite')).toBeInTheDocument()
  })

  it('starts a note from a selected template', async () => {
    const onSelect = vi.fn()
    renderWithProviders(<NoteTypePicker onSelect={onSelect} />)

    fireEvent.click(screen.getByRole('button', { name: /use journal template/i }))

    await waitFor(() => expect(onSelect).toHaveBeenCalledWith('journal', 'journal'))
  })

  it('persists a settings change through the preferences API', async () => {
    renderWithProviders(<SettingsPage />)

    fireEvent.click(await screen.findByRole('button', { name: 'Dark theme' }))

    await waitFor(() =>
      expect(api.updatePreferences).toHaveBeenCalledWith({ theme: 'dark' }),
    )
  })

  it('groups notes by modification date in the calendar', async () => {
    const now = new Date()
    const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString()
    vi.mocked(api.notes).mockResolvedValue(
      notesEnvelope([makeNote({ id: 20, title: 'Standup notes', updated_at: localIso })]),
    )

    renderWithProviders(<CalendarPage />)

    expect(await screen.findByText('Standup notes')).toBeInTheDocument()
    expect(api.notes).toHaveBeenCalledWith(
      expect.objectContaining({
        dateField: 'updated_at',
        perPage: 50,
      }),
    )
  })

  it('shows related notes from the ownership-scoped endpoint', async () => {
    vi.mocked(api.relatedNotes).mockResolvedValue({
      data: [makeNote({ id: 9, title: 'Shared tag note', type: 'study' })],
    })

    renderWithProviders(<RelatedNotes noteId={1} />)

    expect(await screen.findByText('Shared tag note')).toBeInTheDocument()
    expect(api.relatedNotes).toHaveBeenCalledWith('1')
  })

  it('shows an in-app alert for a due reminder', async () => {
    vi.mocked(api.notes).mockResolvedValue(
      notesEnvelope([
        makeNote({
          id: 777,
          title: 'Renew passport',
          reminder_at: new Date(Date.now() - 60_000).toISOString(),
        }),
      ]),
    )

    renderWithProviders(<ReminderNotifications />)

    expect(await screen.findByText('Reminder due')).toBeInTheDocument()
    expect(screen.getByText('Renew passport')).toBeInTheDocument()
  })

  it('links another owned note through the note link dialog', async () => {
    vi.mocked(api.notes).mockResolvedValue(
      notesEnvelope([
        makeNote({ id: 1, title: 'Current note' }),
        makeNote({ id: 2, title: 'Target note' }),
      ]),
    )

    renderWithProviders(
      <NoteLinkDialog
        noteId={1}
        linkedNotes={[]}
        open
        onOpenChange={vi.fn()}
      />,
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Target note' }))

    await waitFor(() => expect(api.createNoteLink).toHaveBeenCalledWith(1, 2))
  })
})
