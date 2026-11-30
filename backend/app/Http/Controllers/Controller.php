<?php

namespace App\Http\Controllers;

use App\Models\Note;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

abstract class Controller
{
    /**
     * Fetch a note through the authenticated user's own relation. A cross-user
     * note therefore behaves exactly like a missing note (404), while the
     * policy check remains as defence in depth.
     */
    protected function ownedNote(Request $request, string|int $id): Note
    {
        $noteId = $this->positiveIntId($id);
        if ($noteId === null) {
            abort(404);
        }

        /** @var Note $note */
        $note = $request->user()->notes()->with('tags')->findOrFail($noteId);
        Gate::authorize('view', $note);

        return $note;
    }

    protected function positiveIntId(string|int $id): ?int
    {
        if (is_int($id)) {
            return $id > 0 ? $id : null;
        }

        if (preg_match('/^\d+$/', $id) !== 1) {
            return null;
        }

        $parsed = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

        return $parsed === false ? null : $parsed;
    }
}
