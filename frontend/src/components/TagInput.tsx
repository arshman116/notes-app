import { Hash, X } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import { addTag, getTagTone, MAX_TAGS, normalizeTag } from '../lib/tags'
import { cn } from '../lib/utils'

interface TagInputProps {
  value: string[]
  onChange: (tags: string[]) => void
  suggestions?: string[]
  disabled?: boolean
}

export function TagInput({
  value,
  onChange,
  suggestions = [],
  disabled = false,
}: TagInputProps) {
  const [draft, setDraft] = useState('')
  const [focused, setFocused] = useState(false)

  function commit(raw: string) {
    const next = addTag(value, raw)
    if (next !== value) onChange(next)
    setDraft('')
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      commit(draft)
      return
    }
    if (event.key === 'Backspace' && draft === '' && value.length > 0) {
      onChange(value.slice(0, -1))
    }
  }

  const remaining = suggestions
    .filter((tag) => !value.includes(tag))
    .filter((tag) => (draft ? tag.includes(draft.toLocaleLowerCase()) : true))
    .slice(0, 6)

  return (
    <div className="space-y-2">
      <div
        className={cn(
          'flex min-h-10 flex-wrap items-center gap-1.5 rounded-xl border border-transparent bg-surface-soft/75 px-3 py-1.5 transition-all focus-within:border-border focus-within:bg-card',
          disabled && 'opacity-60',
        )}
      >
        <Hash className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <label htmlFor="note-tags" className="sr-only">
          Tags
        </label>

        {value.map((tag) => {
          const tone = getTagTone(tag)
          return (
            <span
              key={tag}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border py-0.5 pl-2.5 pr-1 text-xs font-medium',
                tone.badge,
              )}
            >
              <span>#{tag}</span>
              {!disabled && (
                <button
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  className="rounded-full p-0.5 opacity-70 transition-opacity hover:bg-black/5 hover:opacity-100"
                  onClick={() => onChange(value.filter((item) => item !== tag))}
                >
                  <X className="size-3" />
                </button>
              )}
            </span>
          )
        })}

        <input
          id="note-tags"
          value={draft}
          disabled={disabled || value.length >= MAX_TAGS}
          maxLength={30}
          placeholder={
            value.length >= MAX_TAGS
              ? 'Tag limit reached'
              : value.length === 0
                ? 'Add tags (Enter or comma)…'
                : 'Add tag…'
          }
          className="min-w-32 flex-1 bg-transparent py-0.5 text-sm text-foreground outline-none placeholder:text-muted-foreground/75"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false)
            if (draft.trim() !== '') commit(draft)
          }}
        />

        {(focused || value.length > 0) && (
          <span className="ml-auto text-[11px] font-medium text-muted-foreground/80">
            {value.length}/{MAX_TAGS}
          </span>
        )}
      </div>

      {remaining.length > 0 && (focused || draft !== '') && (
        <div className="flex flex-wrap items-center gap-1.5 px-1">
          <span className="text-[11px] text-muted-foreground">Suggestions:</span>
          {remaining.map((tag) => (
            <button
              key={tag}
              type="button"
              onMouseDown={(event) => {
                event.preventDefault()
                commit(tag)
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-2.5 py-0.5 text-xs text-foreground/80 transition-colors hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
            >
              <span className={cn('size-1.5 rounded-full', getTagTone(tag).dot)} aria-hidden="true" />
              {tag}
            </button>
          ))}
        </div>
      )}

      {draft !== '' && normalizeTag(draft) === null && (
        <p className="px-1 text-xs text-destructive">Tags must be 1–30 characters.</p>
      )}
    </div>
  )
}
