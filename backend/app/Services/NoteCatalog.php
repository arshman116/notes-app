<?php

namespace App\Services;

/**
 * Single source of truth for the note type and template metadata exposed by
 * the API and used to validate incoming note payloads.
 */
final class NoteCatalog
{
    /** @return array<int, array{key: string, name: string, description: string, icon: string, accent: string}> */
    public function types(): array
    {
        return [
            [
                'key' => 'general',
                'name' => 'General',
                'description' => 'Everyday notes and quick thoughts.',
                'icon' => 'file-text',
                'accent' => 'sage',
            ],
            [
                'key' => 'study',
                'name' => 'Study',
                'description' => 'Coursework, revision and learning notes.',
                'icon' => 'book-open',
                'accent' => 'sky',
            ],
            [
                'key' => 'work',
                'name' => 'Work',
                'description' => 'Projects, tasks and workplace decisions.',
                'icon' => 'briefcase',
                'accent' => 'slate',
            ],
            [
                'key' => 'ideas',
                'name' => 'Ideas',
                'description' => 'Spark ideas and capture possibilities.',
                'icon' => 'lightbulb',
                'accent' => 'amber',
            ],
            [
                'key' => 'meeting',
                'name' => 'Meeting',
                'description' => 'Agendas, discussion and action items.',
                'icon' => 'users',
                'accent' => 'indigo',
            ],
            [
                'key' => 'todo',
                'name' => 'To-do',
                'description' => 'Checklists and things to remember.',
                'icon' => 'list-checks',
                'accent' => 'teal',
            ],
            [
                'key' => 'journal',
                'name' => 'Journal',
                'description' => 'Daily reflections and personal entries.',
                'icon' => 'book-heart',
                'accent' => 'rose',
            ],
            [
                'key' => 'research',
                'name' => 'Research',
                'description' => 'Questions, findings and sources.',
                'icon' => 'microscope',
                'accent' => 'violet',
            ],
            [
                'key' => 'technical',
                'name' => 'Technical',
                'description' => 'Code, architecture and troubleshooting.',
                'icon' => 'code',
                'accent' => 'stone',
            ],
            [
                'key' => 'personal',
                'name' => 'Personal',
                'description' => 'Private plans, habits and reflections.',
                'icon' => 'heart',
                'accent' => 'coral',
            ],
        ];
    }

    /** @return array<int, string> */
    public function typeKeys(): array
    {
        return array_column($this->types(), 'key');
    }

    /** @return array<int, array{key: string, name: string, description: string, sections: array<int, string>}> */
    public function templates(): array
    {
        return [
            [
                'key' => 'study',
                'name' => 'Study notes',
                'description' => 'Structure a subject, topic and key takeaways.',
                'sections' => ['Subject', 'Topic', 'Key concepts', 'Important points', 'Summary'],
            ],
            [
                'key' => 'meeting',
                'name' => 'Meeting notes',
                'description' => 'Capture attendance, discussion and follow-ups.',
                'sections' => ['Meeting title', 'Date', 'Participants', 'Agenda', 'Discussion', 'Action items'],
            ],
            [
                'key' => 'journal',
                'name' => 'Journal entry',
                'description' => 'Reflect on a day with gentle prompts.',
                'sections' => ["Date", "Today's thoughts", 'Highlights', 'Challenges', 'Reflection'],
            ],
            [
                'key' => 'project',
                'name' => 'Project notes',
                'description' => 'Track goals, requirements and progress.',
                'sections' => ['Project name', 'Objectives', 'Requirements', 'Progress', 'Next steps'],
            ],
            [
                'key' => 'research',
                'name' => 'Research notes',
                'description' => 'Organise a question, evidence and conclusion.',
                'sections' => ['Research question', 'Background', 'Findings', 'Sources', 'Conclusion'],
            ],
        ];
    }

    /** @return array<int, string> */
    public function templateKeys(): array
    {
        return array_column($this->templates(), 'key');
    }

    /** @return array<int, string> */
    public function templateSections(string $key): array
    {
        foreach ($this->templates() as $template) {
            if ($template['key'] === $key) {
                return $template['sections'];
            }
        }

        return [];
    }
}
