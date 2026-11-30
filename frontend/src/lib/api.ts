import type { JSONContent } from '@tiptap/core'

export interface User {
  id: number
  name: string
  email: string
}

export type NoteTypeKey =
  | 'general'
  | 'study'
  | 'work'
  | 'ideas'
  | 'meeting'
  | 'todo'
  | 'journal'
  | 'research'
  | 'technical'
  | 'personal'

export type NoteSort = 'updated' | 'created' | 'title' | 'oldest'

export interface NoteType {
  key: NoteTypeKey
  name: string
  description: string
  icon: string
  accent: string
}

export interface NoteTemplate {
  key: string
  name: string
  description: string
  sections: string[]
}

export interface LinkedNote {
  id: number
  title: string
  type: NoteTypeKey
}

export interface Note {
  id: number
  title: string
  content: JSONContent
  content_text: string | null
  tags: string[]
  type: NoteTypeKey
  is_pinned: boolean
  is_favourite: boolean
  is_archived: boolean
  reminder_at: string | null
  template_key: string | null
  daily_date: string | null
  last_accessed_at: string | null
  checklist_total: number
  checklist_completed: number
  linked_notes?: LinkedNote[]
  created_at: string
  updated_at: string
}

export interface NotePayload {
  title?: string
  content?: JSONContent
  content_text?: string
  tags?: string[]
  type?: NoteTypeKey
  is_pinned?: boolean
  is_favourite?: boolean
  is_archived?: boolean
  reminder_at?: string | null
  template_key?: string | null
  daily_date?: string | null
}

export interface NoteQuery {
  search?: string
  tag?: string
  type?: string
  archived?: boolean
  favourite?: boolean
  pinned?: boolean
  reminder?: 'upcoming' | ''
  dateFrom?: string
  dateTo?: string
  dateField?: 'created_at' | 'updated_at'
  sort?: NoteSort
  page?: number
  perPage?: number
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system'
  accent: 'forest' | 'sage' | 'sky' | 'amber' | 'violet' | 'rose'
  font: 'inter' | 'serif' | 'mono'
  compact: boolean
  view_mode: 'grid' | 'list'
  sidebar_collapsed: boolean
  reminders_enabled: boolean
}

export interface Tag {
  id: number
  name: string
}

export interface Share {
  id: number
  email: string
  created_at: string
  expires_at: string
  revoked_at: string | null
  status: 'active' | 'expired' | 'revoked'
}

export interface SharedNote {
  title: string
  content: JSONContent
}

export interface NotesResponse {
  data: Note[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

export interface ApiEnvelope<T> {
  data: T
}

const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')
const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS'])

let csrfInFlight: Promise<void> | null = null
let unauthorizedHandler: (() => void) | null = null

/** Register a callback for expired/invalid sessions (401 responses). */
export function onUnauthorized(handler: () => void): () => void {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null
  }
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fields: Record<string, string[]>,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const prefix = `${name}=`
  const cookie = document.cookie.split('; ').find((item) => item.startsWith(prefix))
  return cookie ? cookie.slice(prefix.length) : null
}

async function ensureCsrf(force = false): Promise<void> {
  if (typeof document === 'undefined') return
  if (!force && readCookie('XSRF-TOKEN')) return
  if (csrfInFlight) return csrfInFlight

  csrfInFlight = fetch(`${apiUrl}/sanctum/csrf-cookie`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
    .then(() => undefined)
    .finally(() => {
      csrfInFlight = null
    })

  return csrfInFlight
}

function toApiError(status: number, payload: unknown): ApiError {
  if (!isRecord(payload)) {
    return new ApiError(status, status === 0 ? 'Unable to reach the server.' : 'Something went wrong.', {})
  }

  const message = typeof payload.message === 'string' && payload.message.length > 0
    ? payload.message
    : status === 0
      ? 'Unable to reach the server.'
      : `Request failed (${status}).`

  const fields: Record<string, string[]> = {}
  if (isRecord(payload.errors)) {
    for (const [key, value] of Object.entries(payload.errors)) {
      if (Array.isArray(value)) {
        fields[key] = value.filter((item): item is string => typeof item === 'string')
      } else if (typeof value === 'string') {
        fields[key] = [value]
      }
    }
  }

  return new ApiError(status, message, fields)
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  json?: unknown
  signal?: AbortSignal
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
  retryOnCsrfMismatch = true,
): Promise<T> {
  const method = options.method ?? 'GET'
  const isWrite = !safeMethods.has(method)

  if (isWrite) {
    await ensureCsrf()
  }

  const headers = new Headers({
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  })

  if (options.json !== undefined) {
    headers.set('Content-Type', 'application/json')
  }

  if (isWrite) {
    const token = readCookie('XSRF-TOKEN')
    if (token) {
      headers.set('X-XSRF-TOKEN', decodeURIComponent(token))
    }
  }

  let response: Response
  try {
    response = await fetch(`${apiUrl}${path}`, {
      method,
      headers,
      credentials: 'include',
      signal: options.signal ?? null,
      body: options.json === undefined ? null : JSON.stringify(options.json),
    })
  } catch {
    throw new ApiError(0, 'Unable to reach the server. Check that the API is running.', {})
  }

  // Laravel rotates the CSRF token when a session is established. If a write
  // used the pre-login token, refresh it once and replay the request.
  if (response.status === 419 && isWrite && retryOnCsrfMismatch) {
    await ensureCsrf(true)
    return request<T>(path, options, false)
  }

  if (response.status === 401) {
    unauthorizedHandler?.()
  }

  if (response.status === 204) {
    return undefined as T
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw toApiError(response.status, payload)
  }

  return payload as T
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const fieldErrors = Object.values(error.fields).flat()
    return fieldErrors[0] ?? error.message
  }

  return error instanceof Error ? error.message : 'Something went wrong.'
}

/** User-facing copy for page-level failures; never leaks raw backend text. */
export function friendlyMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) return 'Unable to reach the server. Check your connection.'
    if (error.status === 401) return 'Your session ended. Please sign in again.'
    if (error.status === 403) return 'You do not have access to this item.'
    if (error.status === 404) return 'This item is no longer available.'
    if (error.status >= 500) return 'The server had a problem. Please try again.'
  }
  return 'Something went wrong. Please try again.'
}

export const api = {
  /** Initialise the Sanctum CSRF cookie before checking the session. */
  bootstrap: async () => {
    await ensureCsrf(true)
  },

  me: () => request<ApiEnvelope<User>>('/api/v1/auth/me'),

  login: async (email: string, password: string) => {
    const response = await request<ApiEnvelope<User>>('/api/v1/auth/login', {
      method: 'POST',
      json: { email, password },
    })
    await ensureCsrf(true)
    return response
  },

  register: async (name: string, email: string, password: string) => {
    const response = await request<ApiEnvelope<User>>('/api/v1/auth/register', {
      method: 'POST',
      json: { name, email, password },
    })
    await ensureCsrf(true)
    return response
  },

  logout: async () => {
    await request<void>('/api/v1/auth/logout', { method: 'POST' })
    await ensureCsrf(true)
  },

  notes: (filters: NoteQuery = {}) => {
    const params = new URLSearchParams({ page: String(filters.page ?? 1) })
    if (filters.search?.trim()) params.set('search', filters.search.trim())
    if (filters.tag && filters.tag !== 'all') params.set('tag', filters.tag)
    if (filters.type && filters.type !== 'all') params.set('type', filters.type)
    if (filters.archived) params.set('archived', '1')
    if (filters.favourite) params.set('favourite', '1')
    if (filters.pinned) params.set('pinned', '1')
    if (filters.reminder === 'upcoming') params.set('reminder', 'upcoming')
    if (filters.dateFrom) params.set('date_from', filters.dateFrom)
    if (filters.dateTo) params.set('date_to', filters.dateTo)
    if (filters.dateField) params.set('date_field', filters.dateField)
    if (filters.sort) params.set('sort', filters.sort)
    if (filters.perPage) params.set('per_page', String(filters.perPage))
    return request<NotesResponse>(`/api/v1/notes?${params.toString()}`)
  },

  note: (id: number | string) =>
    request<ApiEnvelope<Note>>(`/api/v1/notes/${encodeURIComponent(String(id))}`),

  createNote: (payload: NotePayload) =>
    request<ApiEnvelope<Note>>('/api/v1/notes', { method: 'POST', json: payload }),

  saveNote: (id: number | string, payload: NotePayload) =>
    request<ApiEnvelope<Note>>(`/api/v1/notes/${encodeURIComponent(String(id))}`, {
      method: 'PUT',
      json: payload,
    }),

  deleteNote: (id: number | string) =>
    request<void>(`/api/v1/notes/${encodeURIComponent(String(id))}`, { method: 'DELETE' }),

  noteTypes: () => request<ApiEnvelope<NoteType[]>>('/api/v1/note-types'),

  templates: () => request<ApiEnvelope<NoteTemplate[]>>('/api/v1/templates'),

  preferences: () => request<ApiEnvelope<UserPreferences>>('/api/v1/preferences'),

  updatePreferences: (payload: Partial<UserPreferences>) =>
    request<ApiEnvelope<UserPreferences>>('/api/v1/preferences', {
      method: 'PUT',
      json: payload,
    }),

  dailyNote: (date?: string) =>
    request<ApiEnvelope<Note>>('/api/v1/daily-notes', {
      method: 'POST',
      json: date ? { date } : {},
    }),

  archiveNote: (id: number | string) =>
    request<ApiEnvelope<Note>>(`/api/v1/notes/${encodeURIComponent(String(id))}/archive`, {
      method: 'POST',
    }),

  restoreNote: (id: number | string) =>
    request<ApiEnvelope<Note>>(`/api/v1/notes/${encodeURIComponent(String(id))}/restore`, {
      method: 'POST',
    }),

  relatedNotes: (id: number | string) =>
    request<ApiEnvelope<Note[]>>(`/api/v1/notes/${encodeURIComponent(String(id))}/related`),

  createNoteLink: (id: number | string, targetNoteId: number) =>
    request<ApiEnvelope<Note>>(`/api/v1/notes/${encodeURIComponent(String(id))}/links`, {
      method: 'POST',
      json: { target_note_id: targetNoteId },
    }),

  deleteNoteLink: (id: number | string, targetNoteId: number) =>
    request<void>(
      `/api/v1/notes/${encodeURIComponent(String(id))}/links/${encodeURIComponent(String(targetNoteId))}`,
      { method: 'DELETE' },
    ),

  tags: () => request<ApiEnvelope<Tag[]>>('/api/v1/tags'),

  shares: (noteId: number) => request<ApiEnvelope<Share[]>>(`/api/v1/notes/${noteId}/shares`),

  shareNote: (noteId: number, email: string) =>
    request<ApiEnvelope<Share>>(`/api/v1/notes/${noteId}/shares`, {
      method: 'POST',
      json: { email },
    }),

  revokeShare: (noteId: number, shareId: number) =>
    request<void>(`/api/v1/notes/${noteId}/shares/${shareId}`, { method: 'DELETE' }),

  sharedNote: (token: string) =>
    request<ApiEnvelope<SharedNote>>(`/api/v1/shared/${encodeURIComponent(token)}`),
}
