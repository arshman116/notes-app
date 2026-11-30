<?php

namespace Tests\Feature;

use App\Models\Note;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class NoteLinkTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_link_notes_and_response_contains_minimal_linked_notes(): void
    {
        $user = User::factory()->create();
        $source = $user->notes()->create(['title' => 'Source', 'type' => 'todo']);
        $target = $user->notes()->create(['title' => 'Target', 'type' => 'work']);

        $this->actingAs($user)
            ->postJson('/api/v1/notes/'.$source->id.'/links', ['target_note_id' => $target->id])
            ->assertCreated()
            ->assertJsonPath('data.id', $source->id)
            ->assertJsonPath('data.linked_notes.0.id', $target->id)
            ->assertJsonPath('data.linked_notes.0.title', 'Target')
            ->assertJsonPath('data.linked_notes.0.type', 'work')
            ->assertJsonMissingPath('data.linked_notes.0.content')
            ->assertJsonMissingPath('data.linked_notes.0.tags');

        $this->assertDatabaseHas('note_links', [
            'source_note_id' => $source->id,
            'target_note_id' => $target->id,
        ]);

        $this->postJson('/api/v1/notes/'.$source->id.'/links', ['target_note_id' => $target->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('target_note_id');

        $this->postJson('/api/v1/notes/'.$source->id.'/links', ['target_note_id' => $source->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('target_note_id');
    }

    public function test_links_require_both_notes_to_be_owned(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $source = $owner->notes()->create(['title' => 'Mine']);
        $foreign = $other->notes()->create(['title' => 'Theirs']);

        $this->actingAs($owner)
            ->postJson('/api/v1/notes/'.$source->id.'/links', ['target_note_id' => $foreign->id])
            ->assertNotFound();
        $this->assertDatabaseCount('note_links', 0);

        $this->actingAs($other)
            ->postJson('/api/v1/notes/'.$source->id.'/links', ['target_note_id' => $foreign->id])
            ->assertNotFound();

        $this->postJson('/api/v1/notes/'.$source->id.'/links', ['target_note_id' => 999999])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('target_note_id');
    }

    public function test_link_removal_is_owner_scoped_and_deletion_cascades(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $source = $user->notes()->create(['title' => 'Source']);
        $target = $user->notes()->create(['title' => 'Target']);
        $source->linkedNotes()->attach($target);

        $this->actingAs($other)
            ->deleteJson('/api/v1/notes/'.$source->id.'/links/'.$target->id)
            ->assertNotFound();
        $this->assertDatabaseCount('note_links', 1);

        $this->actingAs($user)
            ->deleteJson('/api/v1/notes/'.$source->id.'/links/'.$target->id)
            ->assertNoContent();
        $this->assertDatabaseCount('note_links', 0);

        $source->linkedNotes()->attach($target);
        $this->assertDatabaseCount('note_links', 1);
        $this->actingAs($user)->deleteJson('/api/v1/notes/'.$target->id)->assertNoContent();
        $this->assertDatabaseCount('note_links', 0);
    }

    public function test_related_notes_share_tags_exclude_self_and_are_owner_scoped(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();
        $source = $user->notes()->create(['title' => 'Source']);
        $sharedTag = $user->tags()->create(['name' => 'shared']);
        $source->tags()->attach($sharedTag);

        $related = [];
        foreach (range(1, 7) as $index) {
            $note = $user->notes()->create(['title' => 'Related '.$index]);
            $note->tags()->attach($sharedTag);
            $related[] = $note->id;
        }

        $unrelated = $user->notes()->create(['title' => 'Unrelated']);
        $foreignTag = $other->tags()->create(['name' => 'shared']);
        $foreign = $other->notes()->create(['title' => 'Foreign']);
        $foreign->tags()->attach($foreignTag);

        $response = $this->actingAs($user)
            ->getJson('/api/v1/notes/'.$source->id.'/related')
            ->assertOk()
            ->assertJsonCount(6, 'data');

        $ids = collect($response->json('data'))->pluck('id')->all();
        $this->assertCount(6, array_intersect($related, $ids));
        $this->assertNotContains($source->id, $ids);
        $this->assertNotContains($unrelated->id, $ids);
        $this->assertNotContains($foreign->id, $ids);

        $this->actingAs($other)
            ->getJson('/api/v1/notes/'.$source->id.'/related')
            ->assertNotFound();
    }
}
