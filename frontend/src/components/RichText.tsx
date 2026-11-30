import type { ReactNode } from 'react'
import type { JSONContent } from '@tiptap/core'
import { cn } from '../lib/utils'

function withMarks(node: JSONContent, children: ReactNode, key: string): ReactNode {
  let output = children
  for (const [index, mark] of (node.marks ?? []).entries()) {
    const markKey = `${key}-mark-${index}-${mark.type}`
    switch (mark.type) {
      case 'bold':
        output = <strong key={markKey}>{output}</strong>
        break
      case 'italic':
        output = <em key={markKey}>{output}</em>
        break
      case 'strike':
        output = <s key={markKey}>{output}</s>
        break
      case 'code':
        output = <code key={markKey}>{output}</code>
        break
      case 'link': {
        const href = mark.attrs?.href
        output =
          typeof href === 'string' && /^(https?:|mailto:)/iu.test(href) ? (
            <a key={markKey} href={href} target="_blank" rel="noopener noreferrer nofollow">
              {output}
            </a>
          ) : (
            <span key={markKey}>{output}</span>
          )
        break
      }
    }
  }
  return output
}

function renderNode(node: JSONContent, key: string): ReactNode {
  if (node.type === 'text') {
    return withMarks(node, node.text ?? '', key)
  }

  const children = (node.content ?? []).map((child, index) =>
    renderNode(child, `${key}-${index}`),
  )

  switch (node.type) {
    case 'doc':
      return <div key={key}>{children}</div>
    case 'paragraph':
      return <p key={key}>{children}</p>
    case 'heading': {
      const level = node.attrs?.level
      if (level === 1) return <h1 key={key}>{children}</h1>
      if (level === 2) return <h2 key={key}>{children}</h2>
      if (level === 3) return <h3 key={key}>{children}</h3>
      return <h3 key={key}>{children}</h3>
    }
    case 'bulletList':
      return <ul key={key}>{children}</ul>
    case 'orderedList':
      return <ol key={key}>{children}</ol>
    case 'listItem':
      return <li key={key}>{children}</li>
    case 'blockquote':
      return <blockquote key={key}>{children}</blockquote>
    case 'codeBlock':
      return (
        <pre key={key}>
          <code>{children}</code>
        </pre>
      )
    case 'hardBreak':
      return <br key={key} />
    case 'horizontalRule':
      return <hr key={key} />
    default:
      return children.length === 1 ? (
        <span key={key}>{children}</span>
      ) : (
        <div key={key}>{children}</div>
      )
  }
}

export function RichText({
  content,
  className,
}: {
  content: JSONContent
  className?: string
}) {
  return (
    <div className={cn('notes-prose max-w-none text-[16.5px] leading-[1.82]', className)}>
      {renderNode(content, 'root')}
    </div>
  )
}
