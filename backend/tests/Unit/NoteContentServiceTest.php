<?php

namespace Tests\Unit;

use App\Services\NoteContentService;
use PHPUnit\Framework\TestCase;

final class NoteContentServiceTest extends TestCase
{
    public function test_it_extracts_plain_text_from_tiptap_json(): void
    {
        $service = new NoteContentService();
        $document = [
            'type' => 'doc',
            'content' => [
                ['type' => 'heading', 'attrs' => ['level' => 2], 'content' => [['type' => 'text', 'text' => 'Title']]],
                ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Some body text']]],
            ],
        ];

        $this->assertSame('Title Some body text', $service->extractText($document));
    }

    public function test_it_strips_dangerous_link_schemes_and_unknown_nodes(): void
    {
        $service = new NoteContentService();
        $sanitised = $service->sanitize([
            'type' => 'doc',
            'content' => [
                ['type' => 'script', 'content' => [['type' => 'text', 'text' => 'alert(1)']]],
                ['type' => 'paragraph', 'content' => [
                    [
                        'type' => 'text',
                        'text' => 'Link',
                        'marks' => [
                            ['type' => 'link', 'attrs' => ['href' => 'javascript:alert(1)']],
                            ['type' => 'bold'],
                            ['type' => 'unknown-mark'],
                        ],
                    ],
                ]],
            ],
        ]);

        $this->assertSame('doc', $sanitised['type']);
        $this->assertCount(1, $sanitised['content']);
        $textNode = $sanitised['content'][0]['content'][0];
        $this->assertSame([['type' => 'bold']], $textNode['marks']);
        $this->assertSame('Link', $service->extractText($sanitised));
    }

    public function test_it_returns_an_empty_document_for_invalid_input(): void
    {
        $service = new NoteContentService();

        $this->assertSame(
            ['type' => 'doc', 'content' => [['type' => 'paragraph']]],
            $service->sanitize(['type' => 'not-a-doc']),
        );

        $this->assertSame(
            ['type' => 'doc', 'content' => [['type' => 'paragraph']]],
            $service->sanitize(['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Root must be doc']]]),
        );
    }

    public function test_it_allows_checklists_tables_and_highlight_marks(): void
    {
        $service = new NoteContentService();
        $sanitised = $service->sanitize([
            'type' => 'doc',
            'content' => [
                [
                    'type' => 'taskList',
                    'content' => [
                        [
                            'type' => 'taskItem',
                            'attrs' => ['checked' => true],
                            'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Done item']]]],
                        ],
                        [
                            'type' => 'taskItem',
                            'attrs' => ['checked' => false],
                            'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Open item']]]],
                        ],
                    ],
                ],
                [
                    'type' => 'table',
                    'content' => [[
                        'type' => 'tableRow',
                        'content' => [
                            [
                                'type' => 'tableHeader',
                                'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Header']]]],
                            ],
                            [
                                'type' => 'tableCell',
                                'content' => [[
                                    'type' => 'paragraph',
                                    'content' => [[
                                        'type' => 'text',
                                        'text' => 'Cell',
                                        'marks' => [['type' => 'highlight'], ['type' => 'bold']],
                                    ]],
                                ]],
                            ],
                        ],
                    ]],
                ],
            ],
        ]);

        $this->assertSame('taskList', $sanitised['content'][0]['type']);
        $this->assertSame('taskItem', $sanitised['content'][0]['content'][0]['type']);
        $this->assertSame(['checked' => true], $sanitised['content'][0]['content'][0]['attrs']);
        $this->assertSame('table', $sanitised['content'][1]['type']);
        $this->assertSame('tableRow', $sanitised['content'][1]['content'][0]['type']);
        $this->assertSame('tableHeader', $sanitised['content'][1]['content'][0]['content'][0]['type']);
        $this->assertSame('tableCell', $sanitised['content'][1]['content'][0]['content'][1]['type']);
        $this->assertSame(
            [['type' => 'highlight'], ['type' => 'bold']],
            $sanitised['content'][1]['content'][0]['content'][1]['content'][0]['content'][0]['marks'],
        );
        $this->assertSame('Done item Open item Header Cell', $service->extractText($sanitised));
        $this->assertSame(['total' => 2, 'completed' => 1], $service->checklistStats($sanitised));
    }

    public function test_it_counts_task_item_text_from_attributes_and_rejects_unsafe_links(): void
    {
        $service = new NoteContentService();

        $this->assertSame(
            ['total' => 1, 'completed' => 0],
            $service->checklistStats([
                'type' => 'doc',
                'content' => [[
                    'type' => 'taskItem',
                    'attrs' => ['checked' => 'yes', 'text' => 'Attribute label'],
                ]],
            ]),
        );
        $this->assertSame('Attribute label', $service->extractText([
            'type' => 'doc',
            'content' => [[
                'type' => 'taskItem',
                'attrs' => ['checked' => false, 'text' => 'Attribute label'],
            ]],
        ]));

        $sanitised = $service->sanitize([
            'type' => 'doc',
            'content' => [[
                'type' => 'paragraph',
                'content' => [[
                    'type' => 'text',
                    'text' => 'Unsafe',
                    'marks' => [
                        ['type' => 'link', 'attrs' => ['href' => 'javascript:alert(1)']],
                        ['type' => 'link', 'attrs' => ['href' => 'mailto:hello@example.com']],
                        ['type' => 'highlight'],
                    ],
                ]],
            ]],
        ]);

        $this->assertSame(
            [['type' => 'link', 'attrs' => ['href' => 'mailto:hello@example.com']], ['type' => 'highlight']],
            $sanitised['content'][0]['content'][0]['marks'],
        );
    }
}
