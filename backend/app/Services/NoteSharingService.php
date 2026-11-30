<?php

namespace App\Services;

use App\Mail\NoteSharedMail;
use App\Models\Note;
use App\Models\NoteShare;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

final class NoteSharingService
{
    public const EXPIRY_DAYS = 7;

    /**
     * Creates a read-only share and emails the secret link to the recipient.
     * Only the SHA-256 hash of the token is persisted; the plain token exists
     * only in memory and in the email delivered to the recipient.
     */
    public function create(Note $note, User $owner, string $email): NoteShare
    {
        $token = Str::random(32);
        $tokenHash = hash('sha256', $token);

        return DB::transaction(function () use ($note, $owner, $email, $token, $tokenHash): NoteShare {
            $share = $note->shares()->create([
                'user_id' => $owner->id,
                'email' => $email,
                'token_hash' => $tokenHash,
                'expires_at' => now()->addDays(self::EXPIRY_DAYS),
                'revoked_at' => null,
            ]);

            $url = rtrim((string) config('app.frontend_url'), '/').'/shared/'.$token;

            Mail::to($share->email)->send(new NoteSharedMail(
                title: $note->title,
                recipient: $share->email,
                url: $url,
                expiresAt: $share->expires_at,
            ));

            return $share;
        });
    }

    public function revoke(NoteShare $share): void
    {
        if ($share->revoked_at === null) {
            $share->update(['revoked_at' => now()]);
        }
    }
}
