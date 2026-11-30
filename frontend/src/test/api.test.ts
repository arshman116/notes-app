import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api, onUnauthorized } from '../lib/api'

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function noContent(): Response {
  return new Response(null, { status: 204 })
}

describe('Sanctum request flow', () => {
  beforeEach(() => {
    vi.unstubAllGlobals()
    document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/'
  })

  it('bootstraps the CSRF cookie before checking the session', async () => {
    const fetchMock = vi.fn().mockResolvedValue(noContent())
    vi.stubGlobal('fetch', fetchMock)

    await api.bootstrap()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/sanctum/csrf-cookie')
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({ credentials: 'include' })
  })

  it('refreshes the CSRF cookie after login rotates the token', async () => {
    document.cookie = 'XSRF-TOKEN=stale-token; path=/'
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(200, { data: { id: 1, name: 'A', email: 'a@b.c' } }))
      .mockResolvedValueOnce(noContent())
    vi.stubGlobal('fetch', fetchMock)

    await api.login('a@b.c', 'password')

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/api/v1/auth/login')
    expect(fetchMock.mock.calls[1]?.[0]).toContain('/sanctum/csrf-cookie')
  })

  it('retries one write after a CSRF token mismatch', async () => {
    document.cookie = 'XSRF-TOKEN=stale-token; path=/'
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(419, { message: 'CSRF token mismatch.' }))
      .mockResolvedValueOnce(noContent())
      .mockResolvedValueOnce(jsonResponse(201, { data: { id: 7 } }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await api.createNote({
      title: 'Retry',
      content: { type: 'doc', content: [] },
      tags: [],
    })

    expect(result.data.id).toBe(7)
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[1]?.[0]).toContain('/sanctum/csrf-cookie')
    expect(fetchMock.mock.calls[2]?.[0]).toContain('/api/v1/notes')
  })

  it('notifies auth state when a protected request returns 401', async () => {
    document.cookie = 'XSRF-TOKEN=stale-token; path=/'
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse(401, { message: 'Unauthenticated.' }))
    vi.stubGlobal('fetch', fetchMock)

    const handler = vi.fn()
    const unsubscribe = onUnauthorized(handler)

    await expect(api.me()).rejects.toMatchObject({ status: 401 })
    expect(handler).toHaveBeenCalledTimes(1)

    unsubscribe()
  })

  it('serializes expanded note filters without losing pagination', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse(200, {
        data: [],
        meta: { current_page: 3, last_page: 4, per_page: 50, total: 150 },
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await api.notes({
      search: 'alpha beta',
      tag: 'work',
      type: 'study',
      archived: true,
      favourite: true,
      pinned: true,
      reminder: 'upcoming',
      dateFrom: '2026-01-01',
      dateTo: '2026-01-31',
      dateField: 'created_at',
      sort: 'oldest',
      page: 3,
      perPage: 50,
    })

    const url = new URL(String(fetchMock.mock.calls[0]?.[0]))
    expect(url.pathname).toBe('/api/v1/notes')
    expect(Object.fromEntries(url.searchParams.entries())).toEqual({
      page: '3',
      search: 'alpha beta',
      tag: 'work',
      type: 'study',
      archived: '1',
      favourite: '1',
      pinned: '1',
      reminder: 'upcoming',
      date_from: '2026-01-01',
      date_to: '2026-01-31',
      date_field: 'created_at',
      sort: 'oldest',
      per_page: '50',
    })
  })

  it('uses the database-backed expansion endpoints', async () => {
    document.cookie = 'XSRF-TOKEN=local-token; path=/'
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { data: {} }))
    vi.stubGlobal('fetch', fetchMock)

    await api.noteTypes()
    await api.templates()
    await api.preferences()
    await api.updatePreferences({ theme: 'dark', compact: true })
    await api.dailyNote('2026-01-30')
    await api.archiveNote(7)
    await api.restoreNote(7)
    await api.relatedNotes(7)
    await api.createNoteLink(7, 9)
    await api.deleteNoteLink(7, 9)

    const calls = fetchMock.mock.calls
    expect(calls).toHaveLength(10)
    expect(calls.map((call) => new URL(String(call[0])).pathname)).toEqual([
      '/api/v1/note-types',
      '/api/v1/templates',
      '/api/v1/preferences',
      '/api/v1/preferences',
      '/api/v1/daily-notes',
      '/api/v1/notes/7/archive',
      '/api/v1/notes/7/restore',
      '/api/v1/notes/7/related',
      '/api/v1/notes/7/links',
      '/api/v1/notes/7/links/9',
    ])
    expect(calls[3]?.[1]).toMatchObject({ method: 'PUT' })
    expect(JSON.parse(String(calls[3]?.[1]?.body))).toEqual({ theme: 'dark', compact: true })
    expect(JSON.parse(String(calls[4]?.[1]?.body))).toEqual({ date: '2026-01-30' })
    expect(JSON.parse(String(calls[8]?.[1]?.body))).toEqual({ target_note_id: 9 })
    expect(calls[9]?.[1]).toMatchObject({ method: 'DELETE' })
  })
})
