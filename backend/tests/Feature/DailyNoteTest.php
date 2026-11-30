<?php

namespace Tests\Feature;

use App\Models\Note;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class DailyNoteTest extends TestCase
{
    use RefreshDatabase;

    public function test_daily_note_is_created_once_with_journal_template_and_sections(): void
    {
        $user = User::factory()->create();
        $today = now()->toDateString();

        $first = $this->actingAs($user)
            ->postJson('/api/v1/daily-notes')
            ->assertCreated()
            ->assertJsonPath('data.title', 'Daily note — '.$today)
            ->assertJsonPath('data.type', 'journal')
            ->assertJsonPath('data.template_key', 'journal')
            ->assertJsonPath('data.daily_date', $today)
            ->assertJsonMissingPath('data.user_id');

        $noteId = $first->json('data.id');

        $this->postJson('/api/v1/daily-notes')->assertOk()
            ->assertJsonPath('data.id', $noteId);

        $this->assertSame(1, Note::where('user_id', $user->id)->where('daily_date', $today)->count());

        /** @var Note $note */
        $note = Note::findOrFail($noteId);
        $this->assertSame('journal', $note->type);
        $this->assertSame('journal', $note->template_key);
        $this->assertSame($today, $note->daily_date->toDateString());

        $headings = collect($note->content['content'])
            ->where('type', 'heading')
            ->pluck('content.0.text')
            ->all();
        $this->assertSame([
            'Daily note — '.$today,
            'Date',
            "Today's thoughts",
            'Highlights',
            'Challenges',
            'Reflection',
        ], $headings);
        $this->assertStringContainsString("Today's thoughts", (string) $note->content_text);
    }

    public function test_explicit_past_date_is_allowed_but_future_and_invalid_dates_are_rejected(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->postJson('/api/v1/daily-notes', ['date' => '2025-01-15'])
            ->assertCreated()
            ->assertJsonPath('data.daily_date', '2025-01-15')
            ->assertJsonPath('data.title', 'Daily note — 2025-01-15');

        $this->postJson('/api/v1/daily-notes', ['date' => now()->addDay()->toDateString()])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('date');
        $this->postJson('/api/v1/daily-notes', ['date' => '15-01-2025'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('date');
    }

    public function test_daily_notes_are_isolated_per_user_and_private(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $date = '2025-02-02';

        $ownerNote = $this->actingAs($owner)
            ->postJson('/api/v1/daily-notes', ['date' => $date])
            ->assertCreated()
            ->json('data.id');

        $otherNote = $this->actingAs($other)
            ->postJson('/api/v1/daily-notes', ['date' => $date])
            ->assertCreated()
            ->json('data.id');

        $this->assertNotSame($ownerNote, $otherNote);

        $this->actingAs($other)
            ->getJson('/api/v1/notes/'.$ownerNote)
            ->assertNotFound();
        $this->actingAs($owner)
            ->getJson('/api/v1/notes/'.$otherNote)
            ->assertNotFound();
    }
}
