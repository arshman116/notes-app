<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\UserPreference;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class PreferenceTest extends TestCase
{
    use RefreshDatabase;

    public function test_preferences_are_created_lazily_with_defaults(): void
    {
        $user = User::factory()->create();

        $this->assertDatabaseCount('user_preferences', 0);

        $this->actingAs($user)
            ->getJson('/api/v1/preferences')
            ->assertOk()
            ->assertJsonPath('data.theme', 'system')
            ->assertJsonPath('data.accent', 'forest')
            ->assertJsonPath('data.font', 'inter')
            ->assertJsonPath('data.compact', false)
            ->assertJsonPath('data.view_mode', 'grid')
            ->assertJsonPath('data.sidebar_collapsed', false)
            ->assertJsonPath('data.reminders_enabled', false)
            ->assertJsonMissingPath('data.user_id');

        $this->assertDatabaseCount('user_preferences', 1);

        $this->getJson('/api/v1/preferences')->assertOk();
        $this->assertDatabaseCount('user_preferences', 1);
    }

    public function test_partial_update_preserves_untouched_fields(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->putJson('/api/v1/preferences', [
            'theme' => 'dark',
            'compact' => true,
        ])
            ->assertOk()
            ->assertJsonPath('data.theme', 'dark')
            ->assertJsonPath('data.compact', true)
            ->assertJsonPath('data.accent', 'forest')
            ->assertJsonPath('data.font', 'inter')
            ->assertJsonPath('data.view_mode', 'grid')
            ->assertJsonPath('data.sidebar_collapsed', false)
            ->assertJsonPath('data.reminders_enabled', false);

        /** @var UserPreference $preferences */
        $preferences = $user->preferences()->firstOrFail();
        $this->assertSame('dark', $preferences->theme);
        $this->assertTrue($preferences->compact);
        $this->assertSame('forest', $preferences->accent);

        $this->putJson('/api/v1/preferences', [
            'view_mode' => 'list',
            'sidebar_collapsed' => true,
            'reminders_enabled' => true,
        ])
            ->assertOk()
            ->assertJsonPath('data.theme', 'dark')
            ->assertJsonPath('data.view_mode', 'list')
            ->assertJsonPath('data.sidebar_collapsed', true)
            ->assertJsonPath('data.reminders_enabled', true);
    }

    public function test_invalid_values_are_rejected_without_changes(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $this->putJson('/api/v1/preferences', ['theme' => 'neon'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('theme');
        $this->putJson('/api/v1/preferences', ['compact' => 'maybe'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('compact');

        $this->assertDatabaseCount('user_preferences', 0);
    }

    public function test_preferences_are_isolated_per_user(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $this->actingAs($owner)
            ->putJson('/api/v1/preferences', ['theme' => 'dark', 'accent' => 'rose'])
            ->assertOk();

        $this->actingAs($other)
            ->getJson('/api/v1/preferences')
            ->assertOk()
            ->assertJsonPath('data.theme', 'system')
            ->assertJsonPath('data.accent', 'forest');

        $this->actingAs($other)
            ->putJson('/api/v1/preferences', ['view_mode' => 'list'])
            ->assertOk()
            ->assertJsonPath('data.view_mode', 'list');

        $this->assertSame(2, UserPreference::count());
        $this->assertSame('dark', $owner->preferences()->firstOrFail()->theme);
        $this->assertSame('rose', $owner->preferences()->firstOrFail()->accent);
        $this->assertSame('list', $other->preferences()->firstOrFail()->view_mode);
    }
}
