<?php

namespace App\Http\Controllers;

use App\Http\Requests\NoteLinkRequest;
use App\Http\Resources\NoteResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

final class NoteLinkController extends Controller
{
    public function store(NoteLinkRequest $request, string $note): JsonResponse
    {
        $source = $this->ownedNote($request, $note);
        Gate::authorize('link', $source);

        $targetId = (int) $request->validated('target_note_id');
        $target = $request->user()->notes()->findOrFail($targetId);
        Gate::authorize('view', $target);

        if ($source->linkedNotes()->whereKey($targetId)->exists()) {
            throw ValidationException::withMessages([
                'target_note_id' => 'These notes are already linked.',
            ]);
        }

        $source->linkedNotes()->attach($targetId);

        return (new NoteResource($source->refresh()->load(['tags', 'linkedNotes'])))
            ->response()
            ->setStatusCode(201);
    }

    public function destroy(Request $request, string $note, string $target): Response
    {
        $source = $this->ownedNote($request, $note);
        Gate::authorize('unlink', $source);

        $targetId = $this->positiveIntId($target);
        if ($targetId === null) {
            abort(404);
        }

        // A link to another user's note must behave like a missing note.
        $request->user()->notes()->findOrFail($targetId);
        $source->linkedNotes()->detach($targetId);

        return response()->noContent();
    }

    public function related(Request $request, string $note): AnonymousResourceCollection
    {
        $source = $this->ownedNote($request, $note);
        Gate::authorize('related', $source);

        $tagIds = $source->tags()->pluck('tags.id');
        $related = $request->user()->notes()
            ->whereKeyNot($source->id)
            ->whereHas('tags', static fn ($builder) => $builder->whereIn('tags.id', $tagIds))
            ->with('tags')
            ->orderByDesc('updated_at')
            ->limit(6)
            ->get();

        return NoteResource::collection($related);
    }
}
