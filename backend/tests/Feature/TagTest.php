<?php

namespace Tests\Feature;

use App\Models\Note;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class TagTest extends TestCase
{
    use RefreshDatabase;

    public function test_tags_are_trimmed_lowercased_deduplicated_and_reused_per_user(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->postJson('/api/v1/notes', [
            'title' => 'First',
            'tags' => [' Work ', 'WORK', ' personal '],
        ])->assertCreated()->assertJsonPath('data.tags.0', 'work')->assertJsonPath('data.tags.1', 'personal');

        $this->postJson('/api/v1/notes', [
            'title' => 'Second',
            'tags' => ['work'],
        ])->assertCreated();

        $this->assertSame(2, Tag::where('user_id', $user->id)->count());
        $this->assertSame(1, Tag::where('user_id', $user->id)->where('name', 'work')->count());
    }

    public function test_tag_filter_only_returns_authenticated_users_notes(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        $mine = $user->notes()->create(['title' => 'My work note', 'content_text' => 'status']);
        $otherNote = $other->notes()->create(['title' => 'Their work note', 'content_text' => 'status']);

        $work = $user->tags()->create(['name' => 'work']);
        $otherWork = $other->tags()->create(['name' => 'work']);
        $mine->tags()->attach($work);
        $otherNote->tags()->attach($otherWork);

        $this->actingAs($user);

        $this->getJson('/api/v1/notes?tag=work')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $mine->id);

        $this->getJson('/api/v1/tags')->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'work');
    }

    public function test_tags_cannot_be_stolen_from_another_user(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $otherTag = $other->tags()->create(['name' => 'private-tag']);

        $this->actingAs($user)
            ->postJson('/api/v1/notes', ['title' => 'Mine', 'tags' => ['private-tag']])
            ->assertCreated()
            ->assertJsonPath('data.tags.0', 'private-tag');

        $this->assertDatabaseHas('tags', ['user_id' => $user->id, 'name' => 'private-tag']);
        $this->assertDatabaseHas('tags', ['id' => $otherTag->id, 'user_id' => $other->id]);
        $this->assertDatabaseMissing('note_tag', ['tag_id' => $otherTag->id]);
    }

    public function test_malformed_tags_are_rejected(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->postJson('/api/v1/notes', ['title' => 'Test', 'tags' => ['']])
            ->assertUnprocessable()->assertJsonValidationErrors('tags.0');

        $this->postJson('/api/v1/notes', ['title' => 'Test', 'tags' => [str_repeat('a', 31)]])
            ->assertUnprocessable()->assertJsonValidationErrors('tags.0');
    }

    public function test_tag_list_requires_authentication(): void
    {
        $this->getJson('/api/v1/tags')->assertUnauthorized();
    }
}
