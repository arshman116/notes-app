export const MAX_TAGS = 30
const MAX_TAG_LENGTH = 30

/**
 * Normalises a tag exactly like the API does: trimmed, whitespace collapsed,
 * lowercased, deduplicated. Returns null when a tag is invalid.
 */
export function normalizeTag(value: string): string | null {
  const normalized = value.trim().replace(/\s+/gu, ' ').toLocaleLowerCase()
  if (normalized.length === 0 || normalized.length > MAX_TAG_LENGTH) return null
  return normalized
}

export function addTag(tags: string[], value: string): string[] {
  const normalized = normalizeTag(value)
  if (normalized === null || tags.includes(normalized) || tags.length >= MAX_TAGS) {
    return tags
  }
  return [...tags, normalized]
}

export interface TagTone {
  badge: string
  dot: string
}

// Deterministic tones stay inside the forest/ivory palette: no random colours.
const TAG_TONES: readonly TagTone[] = [
  {
    badge: 'border-primary/18 bg-accent/75 text-accent-foreground',
    dot: 'bg-primary/70',
  },
  {
    badge: 'border-emerald-700/15 bg-emerald-50/80 text-emerald-900',
    dot: 'bg-emerald-600',
  },
  {
    badge: 'border-teal-700/15 bg-teal-50/80 text-teal-900',
    dot: 'bg-teal-600',
  },
  {
    badge: 'border-border/80 bg-secondary/75 text-secondary-foreground',
    dot: 'bg-muted-foreground/65',
  },
  {
    badge: 'border-emerald-800/12 bg-emerald-50/60 text-emerald-950',
    dot: 'bg-emerald-700',
  },
  {
    badge: 'border-primary/12 bg-surface-soft text-foreground/80',
    dot: 'bg-primary/45',
  },
] as const

export function getTagTone(tag: string): TagTone {
  let hash = 0
  for (let index = 0; index < tag.length; index++) {
    hash = (hash * 31 + tag.charCodeAt(index)) >>> 0
  }
  return TAG_TONES[hash % TAG_TONES.length] ?? TAG_TONES[0]!
}
