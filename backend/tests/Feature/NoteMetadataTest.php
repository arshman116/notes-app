<?php

namespace Tests\Feature;

use App\Models\Note;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

final class NoteMetadataTest extends TestCase
{
    use RefreshDatabase;

    public function test_create_supports_full_metadata_and_reports_checklist_stats(): void
    {
        $user = User::factory()->create();
        $reminder = now()->addDay()->toIso8601String();

        $this->actingAs($user)
            ->postJson('/api/v1/notes', [
                'title' => 'Study plan',
                'content' => [
                    'type' => 'doc',
                    'content' => [[
                        'type' => 'taskList',
                        'content' => [
                            [
                                'type' => 'taskItem',
                                'attrs' => ['checked' => true],
                                'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Done']]]],
                            ],
                            [
                                'type' => 'taskItem',
                                'attrs' => ['checked' => false],
                                'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Todo']]]],
                            ],
                        ],
                    ]],
                ],
                'type' => 'study',
                'is_pinned' => true,
                'is_favourite' => true,
                'is_archived' => false,
                'reminder_at' => $reminder,
                'template_key' => 'study',
            ])
            ->assertCreated()
            ->assertJsonPath('data.type', 'study')
            ->assertJsonPath('data.is_pinned', true)
            ->assertJsonPath('data.is_favourite', true)
            ->assertJsonPath('data.is_archived', false)
            ->assertJsonPath('data.reminder_at', $reminder)
            ->assertJsonPath('data.template_key', 'study')
            ->assertJsonPath('data.daily_date', null)
            ->assertJsonPath('data.checklist_total', 2)
            ->assertJsonPath('data.checklist_completed', 1)
            ->assertJsonPath('data.content_text', 'Done Todo')
            ->assertJsonMissingPath('data.user_id');

        $note = Note::firstOrFail();
        $this->assertSame('study', $note->type);
        $this->assertTrue($note->is_pinned);
        $this->assertSame($reminder, $note->reminder_at->toIso8601String());

        $this->actingAs($user)
            ->postJson('/api/v1/notes', ['title' => 'Plain note'])
            ->assertCreated()
            ->assertJsonPath('data.type', 'general')
            ->assertJsonPath('data.is_pinned', false)
            ->assertJsonPath('data.is_favourite', false)
            ->assertJsonPath('data.is_archived', false)
            ->assertJsonPath('data.reminder_at', null)
            ->assertJsonPath('data.template_key', null)
            ->assertJsonPath('data.daily_date', null)
            ->assertJsonPath('data.last_accessed_at', null)
            ->assertJsonPath('data.checklist_total', 0)
            ->assertJsonPath('data.checklist_completed', 0);
    }

    public function test_put_can_update_only_flags_type_and_reminder(): void
    {
        $user = User::factory()->create();
        $tag = $user->tags()->create(['name' => 'work']);
        $note = $user->notes()->create([
            'title' => 'Original title',
            'content' => ['type' => 'doc', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Keep me']]]]],
            'content_text' => 'Keep me',
        ]);
        $note->tags()->attach($tag);
        $reminder = now()->addDays(3)->toIso8601String();

        $this->actingAs($user)
            ->putJson('/api/v1/notes/'.$note->id, [
                'type' => 'work',
                'is_pinned' => true,
                'is_favourite' => true,
                'reminder_at' => $reminder,
                'template_key' => 'meeting',
            ])
            ->assertOk()
            ->assertJsonPath('data.title', 'Original title')
            ->assertJsonPath('data.content_text', 'Keep me')
            ->assertJsonPath('data.tags.0', 'work')
            ->assertJsonPath('data.type', 'work')
            ->assertJsonPath('data.is_pinned', true)
            ->assertJsonPath('data.is_favourite', true)
            ->assertJsonPath('data.reminder_at', $reminder)
            ->assertJsonPath('data.template_key', 'meeting');

        $fresh = $note->fresh();
        $this->assertSame('Original title', $fresh->title);
        $this->assertSame('Keep me', $fresh->content_text);
        $this->assertSame($reminder, $fresh->reminder_at->toIso8601String());

        $this->actingAs($user)
            ->putJson('/api/v1/notes/'.$note->id, ['reminder_at' => null])
            ->assertOk()
            ->assertJsonPath('data.reminder_at', null);
        $this->assertNull($note->fresh()->reminder_at);
    }

    public function test_invalid_enum_and_datetime_values_are_rejected(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->postJson('/api/v1/notes', ['title' => 'A', 'type' => 'unknown'])
            ->assertUnprocessable()->assertJsonValidationErrors('type');
        $this->postJson('/api/v1/notes', ['title' => 'A', 'template_key' => 'unknown'])
            ->assertUnprocessable()->assertJsonValidationErrors('template_key');
        $this->postJson('/api/v1/notes', ['title' => 'A', 'reminder_at' => 'not-a-date'])
            ->assertUnprocessable()->assertJsonValidationErrors('reminder_at');
        $this->postJson('/api/v1/notes', ['title' => 'A', 'daily_date' => '31-01-2026'])
            ->assertUnprocessable()->assertJsonValidationErrors('daily_date');
    }

    public function test_archive_and_restore_are_owner_scoped_and_control_default_listing(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $note = $owner->notes()->create(['title' => 'Archivable']);
        $active = $owner->notes()->create(['title' => 'Active']);
        $other->notes()->create(['title' => 'Foreign']);

        $this->actingAs($owner)
            ->postJson('/api/v1/notes/'.$note->id.'/archive')
            ->assertOk()
            ->assertJsonPath('data.is_archived', true);
        $this->assertTrue($note->fresh()->is_archived);

        $this->getJson('/api/v1/notes')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $active->id);
        $this->getJson('/api/v1/notes?archived=1')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $note->id);

        $this->actingAs($other)
            ->postJson('/api/v1/notes/'.$note->id.'/restore')
            ->assertNotFound();
        $this->assertTrue($note->fresh()->is_archived);

        $this->actingAs($owner)
            ->postJson('/api/v1/notes/'.$note->id.'/restore')
            ->assertOk()
            ->assertJsonPath('data.is_archived', false);
        $this->getJson('/api/v1/notes')->assertJsonCount(2, 'data');
    }

    public function test_filters_and_sort_modes_work_and_bad_enum_values_are_ignored(): void
    {
        $user = User::factory()->create();

        $alpha = $this->createNote($user, [
            'title' => 'Alpha pinned', 'type' => 'study', 'is_pinned' => true, 'is_favourite' => true,
        ], '2026-01-05 10:00:00', '2026-01-20 10:00:00');
        $beta = $this->createNote($user, [
            'title' => 'Beta work', 'type' => 'work',
        ], '2026-01-10 10:00:00', '2026-01-19 10:00:00');
        $gamma = $this->createNote($user, [
            'title' => 'Gamma future', 'is_pinned' => true, 'reminder_at' => now()->addDays(2),
        ], '2026-01-08 10:00:00', '2026-01-15 10:00:00');
        $delta = $this->createNote($user, [
            'title' => 'Delta future', 'reminder_at' => now()->addDay(),
        ], '2026-01-09 10:00:00', '2026-01-18 10:00:00');
        $past = $this->createNote($user, [
            'title' => 'Past reminder', 'reminder_at' => now()->subDay(),
        ], '2026-01-07 10:00:00', '2026-01-17 10:00:00');

        $this->actingAs($user);

        $this->getJson('/api/v1/notes?type=study')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $alpha->id);
        $this->getJson('/api/v1/notes?favourite=1')->assertOk()
            ->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $alpha->id);
        $this->getJson('/api/v1/notes?pinned=1')->assertOk()
            ->assertJsonCount(2, 'data');

        $this->getJson('/api/v1/notes?reminder=upcoming')->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.title', 'Delta future')
            ->assertJsonPath('data.1.title', 'Gamma future');

        $this->getJson('/api/v1/notes?date_from=2026-01-10&date_to=2026-01-10&date_field=created_at')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $beta->id);

        $this->getJson('/api/v1/notes?sort=created')->assertOk();
        $this->assertSame(
            ['Gamma future', 'Alpha pinned', 'Beta work', 'Delta future', 'Past reminder'],
            $this->titlesFrom('/api/v1/notes?sort=created'),
        );
        $this->getJson('/api/v1/notes?sort=oldest')->assertOk();
        $this->assertSame(
            ['Alpha pinned', 'Gamma future', 'Past reminder', 'Delta future', 'Beta work'],
            $this->titlesFrom('/api/v1/notes?sort=oldest'),
        );
        $this->getJson('/api/v1/notes?sort=title')->assertOk();
        $this->assertSame(
            ['Alpha pinned', 'Beta work', 'Delta future', 'Gamma future', 'Past reminder'],
            $this->titlesFrom('/api/v1/notes?sort=title'),
        );

        $this->getJson('/api/v1/notes?type=bogus&sort=bogus&date_field=bogus')->assertOk()
            ->assertJsonCount(5, 'data');
        $this->assertSame(
            ['Alpha pinned', 'Gamma future', 'Beta work', 'Delta future', 'Past reminder'],
            $this->titlesFrom('/api/v1/notes?type=bogus&sort=bogus&date_field=bogus'),
        );

        $this->getJson('/api/v1/notes?per_page=50')->assertOk()->assertJsonCount(5, 'data');
        unset($past);
    }

    public function test_show_updates_last_accessed_without_changing_updated_at(): void
    {
        $user = User::factory()->create();
        $note = $this->createNote($user, ['title' => 'Read me'], null, '2026-01-01 10:00:00');
        $originalUpdatedAt = $note->fresh()->updated_at->toJSON();

        $this->actingAs($user)
            ->getJson('/api/v1/notes/'.$note->id)
            ->assertOk()
            ->assertJsonPath('data.title', 'Read me')
            ->assertJsonPath('data.updated_at', $originalUpdatedAt)
            ->assertJsonStructure(['data' => ['last_accessed_at']]);

        $fresh = $note->fresh();
        $this->assertNotNull($fresh->last_accessed_at);
        $this->assertSame($originalUpdatedAt, $fresh->updated_at->toJSON());
    }

    /** @param array<string, mixed> $attributes */
    private function createNote(
        User $user,
        array $attributes,
        ?string $createdAt = null,
        ?string $updatedAt = null,
    ): Note {
        /** @var Note $note */
        $note = $user->notes()->create($attributes);

        if ($createdAt !== null || $updatedAt !== null) {
            DB::table('notes')->where('id', $note->id)->update(array_filter([
                'created_at' => $createdAt,
                'updated_at' => $updatedAt,
            ]));
        }

        return $note;
    }

    /** @return array<int, string> */
    private function titlesFrom(string $uri): array
    {
        return collect($this->getJson($uri)->json('data'))->pluck('title')->all();
    }
}
