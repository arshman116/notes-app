<?php

namespace Tests\Feature;

use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class SearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_search_matches_titles(): void
    {
        $user = User::factory()->create();
        $user->notes()->create(['title' => 'Trip to Lisbon']);
        $user->notes()->create(['title' => 'Groceries']);

        $this->actingAs($user)
            ->getJson('/api/v1/notes?search=Lisbon')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Trip to Lisbon');
    }

    public function test_search_uses_generated_plain_text_not_tiptap_json(): void
    {
        $user = User::factory()->create();
        $note = $user->notes()->create([
            'title' => 'Notes',
            'content' => ['type' => 'doc', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Visit the observatory']]]]],
            'content_text' => 'Visit the observatory',
        ]);

        $this->actingAs($user)
            ->getJson('/api/v1/notes?search=observatory')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $note->id);

        $this->assertDatabaseHas('notes', ['id' => $note->id, 'content_text' => 'Visit the observatory']);
    }

    public function test_search_and_tag_filter_work_together(): void
    {
        $user = User::factory()->create();
        $work = $user->tags()->create(['name' => 'work']);
        $personal = $user->tags()->create(['name' => 'personal']);

        $matching = $user->notes()->create(['title' => 'Meeting', 'content_text' => 'Discuss the roadmap']);
        $matching->tags()->attach($work);
        $notMatchingTag = $user->notes()->create(['title' => 'Meeting', 'content_text' => 'Discuss the roadmap']);
        $notMatchingTag->tags()->attach($personal);
        $notMatchingSearch = $user->notes()->create(['title' => 'Meeting', 'content_text' => 'Something else']);
        $notMatchingSearch->tags()->attach($work);

        $this->actingAs($user)
            ->getJson('/api/v1/notes?search=roadmap&tag=work')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $matching->id);
    }

    public function test_empty_search_returns_all_notes(): void
    {
        $user = User::factory()->create();
        $user->notes()->create(['title' => 'One']);
        $user->notes()->create(['title' => 'Two']);

        $this->actingAs($user)
            ->getJson('/api/v1/notes?search=')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    public function test_search_never_exposes_another_users_notes(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $owner->notes()->create(['title' => 'Trip plan', 'content_text' => 'Visit the observatory']);
        $other->notes()->create(['title' => 'Trip plan private', 'content_text' => 'Visit the observatory']);

        $this->actingAs($owner)
            ->getJson('/api/v1/notes?search=observatory')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.content_text', 'Visit the observatory');
    }
}
