import type { JSONContent } from '@tiptap/core'
import type { Note } from '../lib/api'

const EMPTY_DOCUMENT: JSONContent = { type: 'doc', content: [{ type: 'paragraph' }] }

export function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: 1,
    title: 'Untitled note',
    content: EMPTY_DOCUMENT,
    content_text: '',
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
    ...overrides,
  }
}

export function notesEnvelope(notes: Note[]) {
  return {
    data: notes,
    meta: { current_page: 1, last_page: 1, per_page: 12, total: notes.length },
  }
}
