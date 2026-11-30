<?php

namespace Database\Seeders;

use App\Models\Note;
use App\Models\User;
use App\Services\TagService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

final class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->environment('production') && ! (bool) env('SEED_DEMO', false)) {
            throw new RuntimeException('Demo seeding is disabled in production. Set SEED_DEMO=true only when explicitly required.');
        }

        $email = mb_strtolower(trim((string) env('DEMO_EMAIL', 'demo@example.com')));
        $password = (string) env('DEMO_PASSWORD', 'ChangeMe-LocalOnly!');

        $user = User::firstOrCreate(
            ['email' => $email],
            ['name' => 'Demo User', 'password' => $password],
        );

        $tagService = app(TagService::class);

        $samples = [
            [
                'title' => 'Welcome to Notes',
                'content_text' => 'Welcome to Notes Capture ideas and keep them organized. A private space for everything on your mind. Start a new note, add a few tags, and come back whenever you like.',
                'content' => [
                    'type' => 'doc',
                    'content' => [
                        ['type' => 'heading', 'attrs' => ['level' => 2], 'content' => [['type' => 'text', 'text' => 'Welcome to Notes']]],
                        ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Capture ideas and keep them organized. A private space for everything on your mind.']]],
                        ['type' => 'bulletList', 'content' => [
                            ['type' => 'listItem', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Start a new note']]]]],
                            ['type' => 'listItem', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Add a few tags']]]]],
                            ['type' => 'listItem', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Share a note with one person']]]]],
                        ]],
                    ],
                ],
                'tags' => ['welcome', 'getting-started'],
            ],
            [
                'title' => 'Weekly planning',
                'content_text' => 'Weekly planning Review the week, choose three priorities, and leave time for focused work.',
                'content' => [
                    'type' => 'doc',
                    'content' => [
                        ['type' => 'heading', 'attrs' => ['level' => 2], 'content' => [['type' => 'text', 'text' => 'Weekly planning']]],
                        ['type' => 'orderedList', 'content' => [
                            ['type' => 'listItem', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Review the week']]]]],
                            ['type' => 'listItem', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Choose three priorities']]]]],
                            ['type' => 'listItem', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Leave time for focused work']]]]],
                        ]],
                    ],
                ],
                'tags' => ['planning', 'work'],
            ],
            [
                'title' => 'Reading list',
                'content_text' => 'Reading list Books and articles to explore next. Keep the list short and revisit it monthly.',
                'content' => [
                    'type' => 'doc',
                    'content' => [
                        ['type' => 'heading', 'attrs' => ['level' => 2], 'content' => [['type' => 'text', 'text' => 'Reading list']]],
                        ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Books and articles to explore next. Keep the list short and revisit it monthly.']]],
                    ],
                ],
                'tags' => ['personal', 'reading'],
            ],
        ];

        DB::transaction(function () use ($samples, $user, $tagService): void {
            foreach ($samples as $sample) {
                $note = Note::firstOrCreate(
                    ['user_id' => $user->id, 'title' => $sample['title']],
                    ['content' => $sample['content'], 'content_text' => $sample['content_text']],
                );

                $tagService->sync($note, $user, $sample['tags']);
            }
        });
    }
}
