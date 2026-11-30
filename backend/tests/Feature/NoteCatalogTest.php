<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class NoteCatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_note_types_endpoint_returns_all_keys_with_metadata(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->getJson('/api/v1/note-types')
            ->assertOk()
            ->assertJsonCount(10, 'data');

        $types = collect($response->json('data'))->keyBy('key');

        $this->assertSame(
            ['general', 'study', 'work', 'ideas', 'meeting', 'todo', 'journal', 'research', 'technical', 'personal'],
            $types->keys()->all(),
        );
        $this->assertSame('file-text', $types['general']['icon']);
        $this->assertSame('book-open', $types['study']['icon']);
        $this->assertSame('briefcase', $types['work']['icon']);
        $this->assertSame('lightbulb', $types['ideas']['icon']);
        $this->assertSame('users', $types['meeting']['icon']);
        $this->assertSame('list-checks', $types['todo']['icon']);
        $this->assertSame('book-heart', $types['journal']['icon']);
        $this->assertSame('microscope', $types['research']['icon']);
        $this->assertSame('code', $types['technical']['icon']);
        $this->assertSame('heart', $types['personal']['icon']);

        foreach ($types as $type) {
            $this->assertArrayHasKey('name', $type);
            $this->assertArrayHasKey('description', $type);
            $this->assertArrayHasKey('accent', $type);
            $this->assertNotSame('', $type['name']);
            $this->assertNotSame('', $type['description']);
            $this->assertNotSame('', $type['accent']);
        }
    }

    public function test_templates_endpoint_returns_exact_section_labels(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->getJson('/api/v1/templates')
            ->assertOk()
            ->assertJsonCount(5, 'data');

        $templates = collect($response->json('data'))->keyBy('key');

        $this->assertSame(['study', 'meeting', 'journal', 'project', 'research'], $templates->keys()->all());
        $this->assertSame(
            ['Subject', 'Topic', 'Key concepts', 'Important points', 'Summary'],
            $templates['study']['sections'],
        );
        $this->assertSame(
            ['Meeting title', 'Date', 'Participants', 'Agenda', 'Discussion', 'Action items'],
            $templates['meeting']['sections'],
        );
        $this->assertSame(
            ["Date", "Today's thoughts", 'Highlights', 'Challenges', 'Reflection'],
            $templates['journal']['sections'],
        );
        $this->assertSame(
            ['Project name', 'Objectives', 'Requirements', 'Progress', 'Next steps'],
            $templates['project']['sections'],
        );
        $this->assertSame(
            ['Research question', 'Background', 'Findings', 'Sources', 'Conclusion'],
            $templates['research']['sections'],
        );

        foreach ($templates as $template) {
            $this->assertArrayHasKey('name', $template);
            $this->assertArrayHasKey('description', $template);
        }
    }
}
