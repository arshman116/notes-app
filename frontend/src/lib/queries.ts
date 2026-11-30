import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import {
  api,
  ApiError,
  type Note,
  type NotePayload,
  type NoteQuery,
  type NoteTemplate,
  type NoteType,
  type NotesResponse,
  type Share,
  type UserPreferences,
} from './api'

export const queryKeys = {
  notes: (filters: NoteQuery = {}) =>
    [
      'notes',
      {
        search: filters.search ?? '',
        tag: filters.tag ?? '',
        type: filters.type ?? '',
        archived: filters.archived ?? false,
        favourite: filters.favourite ?? false,
        pinned: filters.pinned ?? false,
        reminder: filters.reminder ?? '',
        dateFrom: filters.dateFrom ?? '',
        dateTo: filters.dateTo ?? '',
        dateField: filters.dateField ?? '',
        sort: filters.sort ?? '',
        page: filters.page ?? 1,
        perPage: filters.perPage ?? 0,
      },
    ] as const,
  note: (id: number | string) => ['note', String(id)] as const,
  related: (id: number | string) => ['related', String(id)] as const,
  tags: () => ['tags'] as const,
  shares: (noteId: number | string) => ['shares', String(noteId)] as const,
  noteTypes: () => ['note-types'] as const,
  templates: () => ['templates'] as const,
  preferences: () => ['preferences'] as const,
}

export interface NoteFilters extends NoteQuery {
  enabled?: boolean
}

function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
    return false
  }
  return failureCount < 1
}

export function useNotes(filters: NoteFilters) {
  const { enabled, ...query } = filters
  return useQuery<NotesResponse>({
    queryKey: queryKeys.notes(query),
    queryFn: () => api.notes(query),
    placeholderData: keepPreviousData,
    retry: shouldRetry,
    enabled: enabled ?? true,
  })
}

export function useNote(id: number | string | undefined) {
  return useQuery<Note>({
    queryKey: queryKeys.note(id ?? 'none'),
    queryFn: async () => {
      const response = await api.note(String(id))
      return response.data
    },
    enabled: id !== undefined,
    retry: shouldRetry,
  })
}

export function useNoteTypes() {
  return useQuery<NoteType[]>({
    queryKey: queryKeys.noteTypes(),
    queryFn: async () => (await api.noteTypes()).data,
    retry: shouldRetry,
    staleTime: 5 * 60 * 1000,
  })
}

export function useTemplates() {
  return useQuery<NoteTemplate[]>({
    queryKey: queryKeys.templates(),
    queryFn: async () => (await api.templates()).data,
    retry: shouldRetry,
    staleTime: 5 * 60 * 1000,
  })
}

export function usePreferences() {
  return useQuery<UserPreferences>({
    queryKey: queryKeys.preferences(),
    queryFn: async () => (await api.preferences()).data,
    retry: shouldRetry,
    staleTime: 5 * 60 * 1000,
  })
}

export function useRelatedNotes(id: number | string | undefined) {
  return useQuery<Note[]>({
    queryKey: queryKeys.related(id ?? 'none'),
    queryFn: async () => (await api.relatedNotes(String(id))).data,
    enabled: id !== undefined,
    retry: shouldRetry,
  })
}

export function useTags() {
  return useQuery<string[]>({
    queryKey: queryKeys.tags(),
    queryFn: async () => {
      const response = await api.tags()
      return response.data.map((tag) => tag.name)
    },
    retry: shouldRetry,
  })
}

export function useShares(noteId: number | string | undefined) {
  return useQuery<Share[]>({
    queryKey: queryKeys.shares(noteId ?? 'none'),
    queryFn: async () => (await api.shares(Number(noteId))).data,
    enabled: noteId !== undefined,
    retry: shouldRetry,
  })
}

function refreshNotes(client: QueryClient) {
  return Promise.all([
    client.invalidateQueries({ queryKey: ['notes'] }),
    client.invalidateQueries({ queryKey: ['related'] }),
  ])
}

function cacheNote(client: QueryClient, note: Note, previousId?: number | string) {
  client.setQueryData(queryKeys.note(note.id), note)
  if (previousId !== undefined) {
    client.setQueryData(queryKeys.note(previousId), note)
  }
}

export function useSaveNote() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number | undefined; payload: NotePayload }) =>
      id === undefined ? api.createNote(payload) : api.saveNote(String(id), payload),
    onSuccess: (response, variables) => {
      cacheNote(client, response.data, variables.id)
      void refreshNotes(client)
      void client.invalidateQueries({ queryKey: queryKeys.tags() })
    },
  })
}

export function useUpdateNote() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: NotePayload }) =>
      api.saveNote(String(id), payload),
    onSuccess: (response, variables) => {
      cacheNote(client, response.data, variables.id)
      void refreshNotes(client)
      void client.invalidateQueries({ queryKey: queryKeys.tags() })
    },
  })
}

export function useArchiveNote() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number | string) => api.archiveNote(id),
    onSuccess: (response) => {
      cacheNote(client, response.data)
      void refreshNotes(client)
    },
  })
}

export function useRestoreNote() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number | string) => api.restoreNote(id),
    onSuccess: (response) => {
      cacheNote(client, response.data)
      void refreshNotes(client)
    },
  })
}

export function useCreateDailyNote() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (date?: string) => api.dailyNote(date),
    onSuccess: (response) => {
      cacheNote(client, response.data)
      void refreshNotes(client)
    },
  })
}

export function useDeleteNote() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.deleteNote(String(id)),
    onSuccess: (_, id) => {
      client.removeQueries({ queryKey: queryKeys.note(id) })
      client.removeQueries({ queryKey: queryKeys.related(id) })
      client.removeQueries({ queryKey: queryKeys.shares(id) })
      void refreshNotes(client)
      void client.invalidateQueries({ queryKey: queryKeys.tags() })
    },
  })
}

export function useCreateNoteLink(id: number | string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (targetNoteId: number) => api.createNoteLink(id, targetNoteId),
    onSuccess: (response) => {
      cacheNote(client, response.data, id)
      void refreshNotes(client)
    },
  })
}

export function useDeleteNoteLink(id: number | string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (targetNoteId: number) => api.deleteNoteLink(id, targetNoteId),
    onSuccess: (_, targetNoteId) => {
      const current = client.getQueryData<Note>(queryKeys.note(id))
      if (current) {
        client.setQueryData(queryKeys.note(id), {
          ...current,
          linked_notes: (current.linked_notes ?? []).filter((note) => note.id !== targetNoteId),
        })
      }
      void refreshNotes(client)
    },
  })
}

export function useUpdatePreferences() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (payload: Partial<UserPreferences>) => api.updatePreferences(payload),
    onSuccess: (response) => {
      client.setQueryData(queryKeys.preferences(), response.data)
    },
  })
}

export function useCreateShare(noteId: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (email: string) => api.shareNote(noteId, email),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.shares(noteId) }),
  })
}

export function useRevokeShare(noteId: number) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (shareId: number) => api.revokeShare(noteId, shareId),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.shares(noteId) }),
  })
}
