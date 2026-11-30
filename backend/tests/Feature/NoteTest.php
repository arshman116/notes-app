<?php

namespace Tests\Feature;

use App\Models\Note;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

final class NoteTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_create_list_update_and_delete_a_note(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->postJson('/api/v1/notes', [
            'title' => 'My note',
            'content' => [
                'type' => 'doc',
                'content' => [
                    ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Hello world']]],
                ],
            ],
            'tags' => [' Work ', 'ideas'],
        ])->assertCreated()
            ->assertJsonPath('data.title', 'My note')
            ->assertJsonPath('data.content_text', 'Hello world')
            ->assertJsonPath('data.tags.0', 'work')
            ->assertJsonPath('data.tags.1', 'ideas');

        $note = Note::firstOrFail();
        $this->getJson('/api/v1/notes')->assertOk()
            ->assertJsonPath('data.0.id', $note->id)
            ->assertJsonCount(1, 'data');

        $this->putJson('/api/v1/notes/'.$note->id, [
            'title' => 'Updated note',
            'content' => [
                'type' => 'doc',
                'content' => [
                    ['type' => 'heading', 'attrs' => ['level' => 2], 'content' => [['type' => 'text', 'text' => 'Updated']]],
                    ['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Fresh content']]],
                ],
            ],
            'tags' => ['ideas'],
        ])->assertOk()
            ->assertJsonPath('data.title', 'Updated note')
            ->assertJsonPath('data.content_text', 'Updated Fresh content')
            ->assertJsonPath('data.tags.0', 'ideas');

        $this->deleteJson('/api/v1/notes/'.$note->id)->assertNoContent();
        $this->assertDatabaseMissing('notes', ['id' => $note->id]);
    }

    public function test_update_without_content_preserves_existing_content(): void
    {
        $user = User::factory()->create();
        $note = $user->notes()->create([
            'title' => 'Original',
            'content' => ['type' => 'doc', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Keep me']]]]],
            'content_text' => 'Keep me',
        ]);

        $this->actingAs($user)
            ->putJson('/api/v1/notes/'.$note->id, ['title' => 'Renamed'])
            ->assertOk()
            ->assertJsonPath('data.content_text', 'Keep me');

        $this->assertSame('Keep me', $note->fresh()->content_text);
    }

    public function test_notes_are_sorted_by_most_recently_updated_and_paginated(): void
    {
        $user = User::factory()->create();
        foreach (range(1, 25) as $index) {
            $note = $user->notes()->create(['title' => 'Note '.$index]);
            $timestamp = now()->subMinutes(25 - $index);
            DB::table('notes')->where('id', $note->id)->update([
                'created_at' => $timestamp,
                'updated_at' => $timestamp,
            ]);
        }

        $this->actingAs($user);

        $first = $this->getJson('/api/v1/notes')->assertOk();
        $first->assertJsonCount(20, 'data')
            ->assertJsonPath('data.0.title', 'Note 25')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.last_page', 2);

        $this->getJson('/api/v1/notes?page=2')->assertOk()
            ->assertJsonCount(5, 'data')
            ->assertJsonPath('data.0.title', 'Note 5')
            ->assertJsonPath('data.4.title', 'Note 1');
    }

    public function test_note_validation_returns_422_with_field_errors(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->postJson('/api/v1/notes', ['title' => ''])
            ->assertUnprocessable()->assertJsonValidationErrors('title');

        $this->postJson('/api/v1/notes', ['title' => str_repeat('a', 256)])
            ->assertUnprocessable()->assertJsonValidationErrors('title');

        $this->postJson('/api/v1/notes', ['title' => 'Valid', 'tags' => [str_repeat('x', 31)]])
            ->assertUnprocessable()->assertJsonValidationErrors('tags.0');
    }

    public function test_another_users_note_returns_404_for_every_private_operation(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $note = $owner->notes()->create(['title' => 'Private']);

        $this->actingAs($other);
        $this->getJson('/api/v1/notes/'.$note->id)->assertNotFound();
        $this->putJson('/api/v1/notes/'.$note->id, ['title' => 'Changed'])->assertNotFound();
        $this->deleteJson('/api/v1/notes/'.$note->id)->assertNotFound();

        $this->assertDatabaseHas('notes', ['id' => $note->id, 'title' => 'Private']);
    }

    public function test_deleting_a_note_removes_its_tag_pivots(): void
    {
        $user = User::factory()->create();
        $note = $user->notes()->create(['title' => 'Tagged']);
        $tag = $user->tags()->create(['name' => 'work']);
        $note->tags()->attach($tag);

        $this->actingAs($user)->deleteJson('/api/v1/notes/'.$note->id)->assertNoContent();

        $this->assertDatabaseMissing('note_tag', ['note_id' => $note->id]);
        $this->assertDatabaseHas('tags', ['id' => $tag->id]);
    }

    public function test_non_numeric_note_ids_return_404(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->getJson('/api/v1/notes/not-an-id')->assertNotFound();
        $this->putJson('/api/v1/notes/not-an-id', ['title' => 'Nope'])->assertNotFound();
        $this->deleteJson('/api/v1/notes/not-an-id')->assertNotFound();
    }
}
