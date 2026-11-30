<?php

namespace App\Http\Controllers;

use App\Http\Requests\DailyNoteRequest;
use App\Http\Resources\NoteResource;
use App\Services\NoteCatalog;
use App\Services\NoteContentService;
use Illuminate\Http\JsonResponse;

final class DailyNoteController extends Controller
{
    public function __construct(
        private readonly NoteContentService $contentService,
        private readonly NoteCatalog $catalog,
    ) {
    }

    public function store(DailyNoteRequest $request): JsonResponse
    {
        $date = $request->validated('date') ?? now()->toDateString();
        $content = $this->contentService->sanitize($this->journalDocument($date));

        // Scoping through the user relation keeps the lookup owned; the unique
        // (user_id, daily_date) index prevents concurrent duplicates.
        $note = $request->user()->notes()->firstOrCreate(
            ['daily_date' => $date],
            [
                'title' => 'Daily note — '.$date,
                'content' => $content,
                'content_text' => mb_substr($this->contentService->extractText($content), 0, 100_000),
                'type' => 'journal',
                'template_key' => 'journal',
            ],
        );

        $status = $note->wasRecentlyCreated ? 201 : 200;

        return (new NoteResource($note->load('tags')))->response()->setStatusCode($status);
    }

    /** @return array<string, mixed> */
    private function journalDocument(string $date): array
    {
        $content = [[
            'type' => 'heading',
            'attrs' => ['level' => 1],
            'content' => [['type' => 'text', 'text' => 'Daily note — '.$date]],
        ]];

        foreach ($this->catalog->templateSections('journal') as $section) {
            $content[] = [
                'type' => 'heading',
                'attrs' => ['level' => 2],
                'content' => [['type' => 'text', 'text' => $section]],
            ];

            $content[] = $section === 'Date'
                ? [
                    'type' => 'paragraph',
                    'content' => [['type' => 'text', 'text' => $date]],
                ]
                : ['type' => 'paragraph'];
        }

        return ['type' => 'doc', 'content' => $content];
    }
}
