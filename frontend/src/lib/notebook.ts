import type { JSONContent } from '@tiptap/core'
import {
  BookOpen,
  Briefcase,
  Code2,
  FileText,
  Heart,
  Lightbulb,
  ListChecks,
  Microscope,
  NotebookTabs,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { Note, NoteTemplate, NoteType, NoteTypeKey } from './api'

export const NOTE_TYPES: NoteType[] = [
  {
    key: 'general',
    name: 'General',
    description: 'A blank page for anything worth keeping.',
    icon: 'file-text',
    accent: 'forest',
  },
  {
    key: 'study',
    name: 'Study',
    description: 'Capture concepts, notes and revision cues.',
    icon: 'book-open',
    accent: 'sage',
  },
  {
    key: 'work',
    name: 'Work',
    description: 'Projects, plans and professional writing.',
    icon: 'briefcase',
    accent: 'slate',
  },
  {
    key: 'ideas',
    name: 'Ideas',
    description: 'Loose thoughts that deserve somewhere to land.',
    icon: 'lightbulb',
    accent: 'amber',
  },
  {
    key: 'meeting',
    name: 'Meeting',
    description: 'Agendas, discussion and next actions.',
    icon: 'users',
    accent: 'blue',
  },
  {
    key: 'todo',
    name: 'To-Do',
    description: 'Checklists and small, finishable tasks.',
    icon: 'list-checks',
    accent: 'teal',
  },
  {
    key: 'journal',
    name: 'Journal',
    description: 'A quiet place for daily reflection.',
    icon: 'book-heart',
    accent: 'rose',
  },
  {
    key: 'research',
    name: 'Research',
    description: 'Questions, findings and trusted sources.',
    icon: 'microscope',
    accent: 'blue',
  },
  {
    key: 'technical',
    name: 'Technical',
    description: 'Snippets, systems and engineering notes.',
    icon: 'code',
    accent: 'slate',
  },
  {
    key: 'personal',
    name: 'Personal',
    description: 'Private lists, plans and everyday life.',
    icon: 'heart',
    accent: 'rose',
  },
]

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    key: 'study',
    name: 'Study',
    description: 'Structured notes for a subject or topic.',
    sections: ['Subject', 'Topic', 'Key concepts', 'Important points', 'Summary'],
  },
  {
    key: 'meeting',
    name: 'Meeting',
    description: 'Keep discussion and action items together.',
    sections: ['Meeting title', 'Date', 'Participants', 'Agenda', 'Discussion', 'Action items'],
  },
  {
    key: 'journal',
    name: 'Journal',
    description: 'A gentle daily reflection prompt.',
    sections: ["Today's thoughts", 'Highlights', 'Challenges', 'Reflection'],
  },
  {
    key: 'project',
    name: 'Project',
    description: 'Scope a project from goals to next steps.',
    sections: ['Project name', 'Objectives', 'Requirements', 'Progress', 'Next steps'],
  },
  {
    key: 'research',
    name: 'Research',
    description: 'Organise a question from context to conclusion.',
    sections: ['Research question', 'Background', 'Findings', 'Sources', 'Conclusion'],
  },
]

const ICONS: Record<string, LucideIcon> = {
  'file-text': FileText,
  'book-open': BookOpen,
  briefcase: Briefcase,
  lightbulb: Lightbulb,
  users: Users,
  'list-checks': ListChecks,
  'book-heart': NotebookTabs,
  microscope: Microscope,
  code: Code2,
  heart: Heart,
}

export function typeIcon(type: NoteTypeKey | string | undefined): LucideIcon {
  return ICONS[type ?? ''] ?? FileText
}

export function typeDetails(type: NoteTypeKey | string | undefined): NoteType {
  return NOTE_TYPES.find((item) => item.key === type) ?? NOTE_TYPES[0]!
}

export function templateDetails(key: string | null | undefined): NoteTemplate | undefined {
  return NOTE_TEMPLATES.find((item) => item.key === key)
}

export function templateDocument(key: string): JSONContent {
  const template = templateDetails(key)
  if (!template) return { type: 'doc', content: [{ type: 'paragraph' }] }

  return {
    type: 'doc',
    content: template.sections.flatMap((section) => [
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: section }],
      },
      { type: 'paragraph' },
    ]),
  }
}

export function checklistProgress(note: Pick<Note, 'checklist_total' | 'checklist_completed'>): {
  total: number
  completed: number
} {
  return {
    total: note.checklist_total ?? 0,
    completed: note.checklist_completed ?? 0,
  }
}

export function countChecklist(document: JSONContent): { total: number; completed: number } {
  let total = 0
  let completed = 0

  function walk(node: JSONContent) {
    if (node.type === 'taskItem') {
      total += 1
      if (node.attrs?.checked === true) completed += 1
    }
    for (const child of node.content ?? []) walk(child)
  }

  walk(document)
  return { total, completed }
}
