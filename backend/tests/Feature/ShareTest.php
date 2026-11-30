<?php

namespace Tests\Feature;

use App\Mail\NoteSharedMail;
use App\Models\Note;
use App\Models\NoteShare;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

final class ShareTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
    }

    public function test_share_creation_emails_a_link_and_only_stores_a_hash(): void
    {
        $user = User::factory()->create();
        $note = $user->notes()->create(['title' => 'A shared note']);

        $this->actingAs($user)
            ->postJson('/api/v1/notes/'.$note->id.'/shares', ['email' => 'reader@example.com'])
            ->assertCreated()
            ->assertJsonPath('data.email', 'reader@example.com')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonMissingPath('data.token_hash');

        $sent = null;
        Mail::assertSent(NoteSharedMail::class, function (NoteSharedMail $mail) use (&$sent): bool {
            $sent = $mail;

            return $mail->recipient === 'reader@example.com';
        });

        $this->assertNotNull($sent);
        $token = basename((string) parse_url($sent->url, PHP_URL_PATH));
        $this->assertSame(32, strlen($token));
        $this->assertMatchesRegularExpression('/^[A-Za-z0-9]{32}$/', $token);

        $share = $note->shares()->firstOrFail();
        $this->assertSame(hash('sha256', $token), $share->token_hash);
        $this->assertDatabaseMissing('note_shares', ['token_hash' => $token]);
        $this->assertSame(7, abs((int) $share->expires_at->diffInDays($share->created_at)));

        $html = $sent->render();
        $this->assertStringContainsString('reader@example.com', $html);
        $this->assertStringContainsString('A shared note', $html);
        $this->assertStringContainsString($sent->url, $html);
        $this->assertStringContainsString('expires', strtolower($html));
    }

    public function test_valid_shared_link_is_public_read_only_and_exposes_no_metadata(): void
    {
        [$user, $note, $token] = $this->createShare();

        $this->getJson('/api/v1/shared/'.$token)->assertOk()
            ->assertJsonPath('data.title', $note->title)
            ->assertJsonPath('data.content.type', 'doc')
            ->assertJsonMissingPath('data.id')
            ->assertJsonMissingPath('data.tags')
            ->assertJsonMissingPath('data.user_id')
            ->assertJsonMissingPath('data.updated_at');

        unset($user);
        $this->postJson('/api/v1/shared/'.$token, ['title' => 'Hacked'])->assertStatus(405);
        $this->putJson('/api/v1/shared/'.$token, ['title' => 'Hacked'])->assertStatus(405);
        $this->deleteJson('/api/v1/shared/'.$token)->assertStatus(405);
    }

    public function test_revoked_share_returns_404_immediately(): void
    {
        [$user, $note, $token] = $this->createShare();
        $share = $note->shares()->firstOrFail();

        $this->getJson('/api/v1/shared/'.$token)->assertOk();

        $this->actingAs($user)
            ->deleteJson('/api/v1/notes/'.$note->id.'/shares/'.$share->id)
            ->assertNoContent();

        $this->assertNotNull($share->fresh()->revoked_at);
        $this->getJson('/api/v1/shared/'.$token)->assertNotFound();

        $this->actingAs($user)
            ->getJson('/api/v1/notes/'.$note->id.'/shares')
            ->assertOk()
            ->assertJsonPath('data.0.status', 'revoked');
    }

    public function test_invalid_tampered_and_expired_tokens_return_404(): void
    {
        [$user, $note, $token] = $this->createShare();
        unset($user);

        $expiredToken = str_repeat('q', 32);
        $note->shares()->create([
            'user_id' => $note->user_id,
            'email' => 'expired@example.com',
            'token_hash' => hash('sha256', $expiredToken),
            'expires_at' => now()->subSecond(),
        ]);

        $this->getJson('/api/v1/shared/'.$token)->assertOk();
        $this->getJson('/api/v1/shared/'.$expiredToken)->assertNotFound();
        $this->getJson('/api/v1/shared/'.str_repeat('b', 32))->assertNotFound();
        $this->getJson('/api/v1/shared/'.str_repeat('a', 31))->assertNotFound();
        $this->getJson('/api/v1/shared/'.urlencode('<script>alert(1)</script>'))->assertNotFound();
    }

    public function test_deleting_a_note_invalidates_its_shares(): void
    {
        [$user, $note, $token] = $this->createShare();

        $this->actingAs($user)->deleteJson('/api/v1/notes/'.$note->id)->assertNoContent();

        $this->assertDatabaseCount('note_shares', 0);
        $this->getJson('/api/v1/shared/'.$token)->assertNotFound();
    }

    public function test_re_sharing_creates_a_new_token_each_time(): void
    {
        $user = User::factory()->create();
        $note = $user->notes()->create(['title' => 'Shared twice']);
        $tokens = [];

        $this->actingAs($user);
        foreach (['first@example.com', 'second@example.com'] as $email) {
            $this->postJson('/api/v1/notes/'.$note->id.'/shares', ['email' => $email])->assertCreated();
        }

        Mail::assertSent(NoteSharedMail::class, 2);
        Mail::assertSent(NoteSharedMail::class, function (NoteSharedMail $mail) use (&$tokens): bool {
            $tokens[] = basename((string) parse_url($mail->url, PHP_URL_PATH));

            return true;
        });

        $this->assertCount(2, array_unique($tokens));
        $this->assertSame(2, $note->shares()->count());
    }

    public function test_another_user_cannot_manage_shares_of_a_note(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $note = $owner->notes()->create(['title' => 'Private']);
        $share = NoteShare::create([
            'note_id' => $note->id,
            'user_id' => $owner->id,
            'email' => 'reader@example.com',
            'token_hash' => hash('sha256', str_repeat('a', 32)),
            'expires_at' => now()->addDays(7),
        ]);

        $this->actingAs($other);
        $this->getJson('/api/v1/notes/'.$note->id.'/shares')->assertNotFound();
        $this->postJson('/api/v1/notes/'.$note->id.'/shares', ['email' => 'x@example.com'])->assertNotFound();
        $this->deleteJson('/api/v1/notes/'.$note->id.'/shares/'.$share->id)->assertNotFound();
        $this->assertNull($share->fresh()->revoked_at);
    }

    public function test_share_email_validation_returns_field_errors(): void
    {
        $user = User::factory()->create();
        $note = $user->notes()->create(['title' => 'Note']);

        $this->actingAs($user)
            ->postJson('/api/v1/notes/'.$note->id.'/shares', ['email' => 'not-an-email'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('email');
    }

    /** @return array{0: User, 1: Note, 2: string} */
    private function createShare(): array
    {
        $user = User::factory()->create();
        $note = $user->notes()->create([
            'title' => 'Shared note',
            'content' => ['type' => 'doc', 'content' => [['type' => 'paragraph', 'content' => [['type' => 'text', 'text' => 'Shared body']]]]],
            'content_text' => 'Shared body',
        ]);

        $this->actingAs($user)
            ->postJson('/api/v1/notes/'.$note->id.'/shares', ['email' => 'reader@example.com'])
            ->assertCreated();

        $sent = null;
        Mail::assertSent(NoteSharedMail::class, function (NoteSharedMail $mail) use (&$sent): bool {
            $sent = $mail;

            return true;
        });

        $this->assertNotNull($sent);

        return [$user, $note, basename((string) parse_url($sent->url, PHP_URL_PATH))];
    }
}
