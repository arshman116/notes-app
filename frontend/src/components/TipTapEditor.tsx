import type { JSONContent } from '@tiptap/core'
import HighlightExtension from '@tiptap/extension-highlight'
import Placeholder from '@tiptap/extension-placeholder'
import { TaskItem } from '@tiptap/extension-list/task-item'
import { TaskList } from '@tiptap/extension-list/task-list'
import { TableKit } from '@tiptap/extension-table/kit'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  Bold,
  CheckSquare,
  Code,
  Code2,
  Eraser,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  MoreHorizontal,
  Quote,
  Redo2,
  Strikethrough,
  Table2,
  Undo2,
  Unlink,
} from 'lucide-react'
import { useEffect, useState, type ButtonHTMLAttributes, type Ref } from 'react'
import { cn } from '../lib/utils'
import { Button } from './ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog'
import { Input } from './ui/input'
import { Label } from './ui/label'

interface TipTapEditorProps {
  value: JSONContent
  onChange: (value: JSONContent) => void
  resetKey?: string
  disabled?: boolean
}

const EMPTY_DOCUMENT: JSONContent = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
}

interface ToolbarButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean
  label: string
  ref?: Ref<HTMLButtonElement>
}

function ToolbarButton({ active, label, className, children, ...props }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40',
        active
          ? 'border border-primary/20 bg-accent font-medium text-accent-foreground shadow-2xs'
          : 'text-muted-foreground hover:bg-surface-soft hover:text-foreground',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}

function ToolbarDivider() {
  return <span className="mx-1 h-4 w-px shrink-0 bg-border" aria-hidden="true" />
}

function Toolbar({ editor, onLink }: { editor: Editor; onLink: () => void }) {
  return (
    <div
      className="sticky top-14 z-20 mb-6 flex items-center gap-0.5 overflow-x-auto rounded-xl border border-border bg-card/92 px-2 py-1.5 shadow-xs backdrop-blur-xl md:top-3"
      role="toolbar"
      aria-label="Text formatting"
    >
      <ToolbarButton
        label="Heading 1"
        active={editor.isActive('heading', { level: 1 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        disabled={!editor.isEditable}
      >
        <Heading1 className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Heading 2"
        active={editor.isActive('heading', { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        disabled={!editor.isEditable}
      >
        <Heading2 className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Heading 3"
        active={editor.isActive('heading', { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        disabled={!editor.isEditable}
      >
        <Heading3 className="size-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Bold"
        active={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
        disabled={!editor.isEditable}
      >
        <Bold className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Italic"
        active={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        disabled={!editor.isEditable}
      >
        <Italic className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Add or edit link"
        active={editor.isActive('link')}
        onClick={onLink}
        disabled={!editor.isEditable}
      >
        <Link2 className="size-4" />
      </ToolbarButton>

      <ToolbarDivider />

      <ToolbarButton
        label="Bullet list"
        active={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        disabled={!editor.isEditable}
      >
        <List className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Numbered list"
        active={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        disabled={!editor.isEditable}
      >
        <ListOrdered className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Checklist"
        active={editor.isActive('taskList')}
        onClick={() => editor.chain().focus().toggleTaskList().run()}
        disabled={!editor.isEditable}
      >
        <CheckSquare className="size-4" />
      </ToolbarButton>
      <ToolbarButton
        label="Highlight"
        active={editor.isActive('highlight')}
        onClick={() => editor.chain().focus().toggleHighlight().run()}
        disabled={!editor.isEditable}
      >
        <Highlighter className="size-4" />
      </ToolbarButton>

      <div className="ml-auto flex shrink-0 items-center gap-0.5 pl-2">
        <ToolbarButton
          label="Undo"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.isEditable || !editor.can().undo()}
        >
          <Undo2 className="size-4" />
        </ToolbarButton>
        <ToolbarButton
          label="Redo"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.isEditable || !editor.can().redo()}
        >
          <Redo2 className="size-4" />
        </ToolbarButton>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <ToolbarButton label="More formatting">
              <MoreHorizontal className="size-4" />
            </ToolbarButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              More formatting
            </DropdownMenuLabel>
            <DropdownMenuItem
              disabled={!editor.isEditable}
              onSelect={() => editor.chain().focus().toggleStrike().run()}
            >
              <Strikethrough className="size-4 text-muted-foreground" /> Strikethrough
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!editor.isEditable}
              onSelect={() => editor.chain().focus().toggleCode().run()}
            >
              <Code className="size-4 text-muted-foreground" /> Inline code
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!editor.isEditable}
              onSelect={() => editor.chain().focus().toggleBlockquote().run()}
            >
              <Quote className="size-4 text-muted-foreground" /> Blockquote
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!editor.isEditable}
              onSelect={() => editor.chain().focus().toggleCodeBlock().run()}
            >
              <Code2 className="size-4 text-muted-foreground" /> Code block
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!editor.isEditable}
              onSelect={() =>
                editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
              }
            >
              <Table2 className="size-4 text-muted-foreground" /> Insert table
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!editor.isEditable}
              onSelect={() => editor.chain().focus().setHorizontalRule().run()}
            >
              <Minus className="size-4 text-muted-foreground" /> Divider
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!editor.isEditable || !editor.isActive('link')}
              onSelect={() => editor.chain().focus().unsetLink().run()}
            >
              <Unlink className="size-4 text-muted-foreground" /> Remove link
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!editor.isEditable}
              onSelect={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
            >
              <Eraser className="size-4 text-muted-foreground" /> Clear formatting
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}

function safeUrl(value: string): string | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  const url = /^[a-z][a-z\d+.-]*:/iu.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const parsed = new URL(url)
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol) ? url : null
  } catch {
    return null
  }
}

export function TipTapEditor({
  value,
  onChange,
  resetKey,
  disabled = false,
}: TipTapEditorProps) {
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkValue, setLinkValue] = useState('')
  const [linkError, setLinkError] = useState<string | null>(null)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          protocols: ['http', 'https', 'mailto'],
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      HighlightExtension.configure({ multicolor: false }),
      TableKit.configure({ table: { resizable: false } }),
      Placeholder.configure({
        placeholder: 'Start writing your note…',
      }),
    ],
    content: value ?? EMPTY_DOCUMENT,
    editable: !disabled,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'tiptap min-h-[380px] outline-none focus:outline-none',
        'aria-label': 'Note content',
      },
    },
    onUpdate: ({ editor: current }) => {
      onChange(current.getJSON())
    },
  })

  // Load a different note without resetting the document on every keystroke.
  useEffect(() => {
    if (editor && !editor.isDestroyed) {
      editor.commands.setContent(value ?? EMPTY_DOCUMENT, { emitUpdate: false })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, resetKey])

  useEffect(() => {
    editor?.setEditable(!disabled)
  }, [disabled, editor])

  if (!editor) {
    return <div className="min-h-[400px] border-t border-border/60 pt-6" />
  }

  function openLinkDialog() {
    if (!editor) return
    const href = editor.getAttributes('link').href
    setLinkValue(typeof href === 'string' ? href : '')
    setLinkError(null)
    setLinkOpen(true)
  }

  function applyLink() {
    if (!editor) return
    const url = safeUrl(linkValue)
    if (url === null) {
      setLinkError('Enter a valid http(s) or mailto link.')
      return
    }
    if (editor.state.selection.empty && !editor.isActive('link')) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: 'text',
          text: url,
          marks: [{ type: 'link', attrs: { href: url } }],
        })
        .run()
    } else {
      editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
    }
    setLinkOpen(false)
  }

  return (
    <div className={cn('w-full', disabled && 'opacity-85')}>
      <Toolbar editor={editor} onLink={openLinkDialog} />
      <EditorContent editor={editor} />

      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add link</DialogTitle>
            <DialogDescription>
              Enter an http(s) or mailto URL to link selected text or insert a new link.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="link-url">URL</Label>
            <Input
              id="link-url"
              value={linkValue}
              onChange={(event) => {
                setLinkValue(event.target.value)
                setLinkError(null)
              }}
              placeholder="https://example.com"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  applyLink()
                }
              }}
            />
            {linkError && <p className="text-sm text-destructive">{linkError}</p>}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLinkOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={applyLink}>
              Apply link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
