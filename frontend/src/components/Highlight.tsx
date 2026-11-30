import type { ReactNode } from 'react'

/**
 * Highlights a search term without using innerHTML. The backend already
 * performs the actual search over derived plain text; this is presentation
 * only, so TipTap JSON never enters the DOM as raw HTML.
 */
export function Highlight({ text, query }: { text: string; query: string }): ReactNode {
  const needle = query.trim().toLocaleLowerCase()
  if (needle === '') return text

  const parts: ReactNode[] = []
  const haystack = text.toLocaleLowerCase()
  let cursor = 0
  let match = haystack.indexOf(needle, cursor)

  while (match !== -1) {
    if (match > cursor) parts.push(text.slice(cursor, match))
    parts.push(
      <mark key={`${match}-${parts.length}`} className="search-highlight">
        {text.slice(match, match + needle.length)}
      </mark>,
    )
    cursor = match + needle.length
    match = haystack.indexOf(needle, cursor)
  }

  if (cursor < text.length) parts.push(text.slice(cursor))
  return parts.length > 0 ? parts : text
}
