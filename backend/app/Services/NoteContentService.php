<?php

namespace App\Services;

/**
 * Sanitises TipTap JSON before persistence and derives the searchable plain
 * text. The API never accepts raw HTML and never renders stored content as
 * HTML, which prevents script injection in shared notes.
 */
final class NoteContentService
{
    private const MAX_DEPTH = 50;

    private const MAX_NODES = 5000;

    private const ALLOWED_NODES = [
        'doc',
        'paragraph',
        'text',
        'heading',
        'bulletList',
        'orderedList',
        'listItem',
        'blockquote',
        'hardBreak',
        'horizontalRule',
        'codeBlock',
        'taskList',
        'taskItem',
        'table',
        'tableRow',
        'tableCell',
        'tableHeader',
    ];

    private const ALLOWED_MARKS = ['bold', 'italic', 'strike', 'code', 'link', 'highlight'];

    private int $nodeCount = 0;

    public function emptyDocument(): array
    {
        return ['type' => 'doc', 'content' => [['type' => 'paragraph']]];
    }

    public function sanitize(mixed $content): array
    {
        $this->nodeCount = 0;

        $document = $this->sanitizeNode($content, 0);

        if ($document === null || ($document['type'] ?? null) !== 'doc') {
            return $this->emptyDocument();
        }

        return $document;
    }

    public function extractText(mixed $content): string
    {
        $text = $this->collectText($content);
        $text = preg_replace('/\s+/u', ' ', $text) ?? '';

        return trim($text);
    }

    /**
     * Count taskItem nodes in a TipTap document for checklist progress.
     *
     * @return array{total: int, completed: int}
     */
    public function checklistStats(array $content): array
    {
        $total = 0;
        $completed = 0;

        $walk = function (mixed $node) use (&$walk, &$total, &$completed): void {
            if (! is_array($node)) {
                return;
            }

            if (($node['type'] ?? null) === 'taskItem') {
                $total++;
                if (($node['attrs']['checked'] ?? false) === true) {
                    $completed++;
                }
            }

            foreach ($node['content'] ?? [] as $child) {
                $walk($child);
            }
        };

        $walk($content);

        return ['total' => $total, 'completed' => $completed];
    }

    private function sanitizeNode(mixed $node, int $depth): ?array
    {
        if ($depth > self::MAX_DEPTH || ++$this->nodeCount > self::MAX_NODES || ! is_array($node)) {
            return null;
        }

        $type = $node['type'] ?? null;
        if (! is_string($type) || ! in_array($type, self::ALLOWED_NODES, true)) {
            return null;
        }

        $clean = ['type' => $type];

        if ($type === 'text') {
            $text = $node['text'] ?? '';
            $clean['text'] = is_string($text) ? $text : '';
            $clean['marks'] = $this->sanitizeMarks($node['marks'] ?? []);
        } else {
            if ($type === 'heading') {
                $level = $node['attrs']['level'] ?? 2;
                $clean['attrs'] = ['level' => is_int($level) && $level >= 1 && $level <= 3 ? $level : 2];
            }

            if ($type === 'taskItem') {
                $checked = $node['attrs']['checked'] ?? false;
                $clean['attrs'] = ['checked' => $checked === true];
            }

            if ($type === 'link') {
                // TipTap represents links as marks; this branch is defensive
                // for clients that mistakenly send a link node.
                $href = $node['attrs']['href'] ?? null;
                if ($this->safeHref($href) === null) {
                    return null;
                }
                $clean['attrs'] = ['href' => $href];
            }

            $children = [];
            $rawContent = $node['content'] ?? [];
            if (is_array($rawContent)) {
                foreach ($rawContent as $child) {
                    $sanitisedChild = $this->sanitizeNode($child, $depth + 1);
                    if ($sanitisedChild !== null) {
                        $children[] = $sanitisedChild;
                    }
                }
            }
            if ($children !== []) {
                $clean['content'] = $children;
            }
        }

        return $clean;
    }

    private function sanitizeMarks(mixed $marks): array
    {
        if (! is_array($marks)) {
            return [];
        }

        $clean = [];
        foreach ($marks as $mark) {
            if (! is_array($mark)) {
                continue;
            }

            $type = $mark['type'] ?? null;
            if (! is_string($type) || ! in_array($type, self::ALLOWED_MARKS, true)) {
                continue;
            }

            $cleanMark = ['type' => $type];
            if ($type === 'link') {
                $href = $mark['attrs']['href'] ?? null;
                $href = $this->safeHref($href);
                if ($href === null) {
                    continue;
                }
                $cleanMark['attrs'] = ['href' => $href];
            }
            $clean[] = $cleanMark;
        }

        return $clean;
    }

    private function safeHref(mixed $href): ?string
    {
        if (! is_string($href) || $href === '') {
            return null;
        }

        // Reject control characters and protocol-relative URLs.
        if (preg_match('/[\x00-\x20\x7F]/', $href) || str_starts_with($href, '//')) {
            return null;
        }

        $parts = parse_url($href);
        if ($parts === false) {
            return null;
        }

        $scheme = strtolower($parts['scheme'] ?? '');
        if ($scheme !== '' && ! in_array($scheme, ['http', 'https', 'mailto'], true)) {
            return null;
        }

        return $href;
    }

    private function collectText(mixed $node): string
    {
        if (! is_array($node)) {
            return '';
        }

        $text = is_string($node['text'] ?? null) ? $node['text'].' ' : '';
        $childrenText = '';

        foreach ($node['content'] ?? [] as $child) {
            $childrenText .= $this->collectText($child);
        }

        // Some task-item clients keep the label in an attribute instead of a
        // child text node; include it without double counting child text.
        if (($node['type'] ?? null) === 'taskItem'
            && trim($childrenText) === ''
            && is_string($node['attrs']['text'] ?? null)) {
            $text .= $node['attrs']['text'].' ';
        }

        return $text.$childrenText;
    }
}
