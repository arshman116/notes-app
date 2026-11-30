<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_creates_an_account_and_starts_a_session(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Ada Lovelace',
            'email' => 'Ada@Example.com',
            'password' => 'a-strong-password',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.email', 'ada@example.com')
            ->assertJsonMissingPath('data.password');

        $this->assertDatabaseHas('users', ['email' => 'ada@example.com']);
        $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.email', 'ada@example.com');
    }

    public function test_login_and_logout_work_with_session_cookies(): void
    {
        $user = User::factory()->create([
            'email' => 'member@example.com',
            'password' => 'correct-password',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'member@example.com',
            'password' => 'correct-password',
        ])->assertOk()->assertJsonPath('data.id', $user->id);

        $this->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.id', $user->id);

        $this->postJson('/api/v1/auth/logout')->assertNoContent();
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_login_normalizes_email_casing_and_whitespace(): void
    {
        $user = User::factory()->create([
            'email' => 'member@example.com',
            'password' => 'correct-password',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => '  Member@Example.COM  ',
            'password' => 'correct-password',
        ])->assertOk()->assertJsonPath('data.id', $user->id);
    }

    public function test_invalid_credentials_return_field_specific_validation_error(): void
    {
        User::factory()->create(['email' => 'member@example.com', 'password' => 'correct-password']);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'member@example.com',
            'password' => 'wrong-password',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    public function test_registration_validation_is_enforced(): void
    {
        $this->postJson('/api/v1/auth/register', [
            'name' => '',
            'email' => 'not-an-email',
            'password' => 'short',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_private_endpoints_require_authentication(): void
    {
        $this->getJson('/api/v1/notes')->assertUnauthorized();
        $this->postJson('/api/v1/notes', ['title' => 'Nope'])->assertUnauthorized();
        $this->getJson('/api/v1/notes/1')->assertUnauthorized();
        $this->getJson('/api/v1/tags')->assertUnauthorized();
        $this->getJson('/api/v1/notes/1/shares')->assertUnauthorized();
        $this->getJson('/api/v1/shared/'.str_repeat('a', 32))->assertNotFound();
    }
}
