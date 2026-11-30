<?php

namespace App\Http\Controllers;

use App\Http\Resources\SharedNoteResource;
use App\Models\NoteShare;
use Illuminate\Http\Resources\Json\JsonResource;

final class SharedNoteController extends Controller
{
    public function show(string $token): JsonResource
    {
        if (preg_match('/^[A-Za-z0-9]{32}$/', $token) !== 1) {
            abort(404, 'Not found.');
        }

        $share = NoteShare::query()
            ->where('token_hash', hash('sha256', $token))
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->with('note')
            ->firstOrFail();

        return new SharedNoteResource($share->note);
    }
}
