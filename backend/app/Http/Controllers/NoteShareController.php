<?php

namespace App\Http\Controllers;

use App\Http\Requests\ShareRequest;
use App\Http\Resources\ShareResource;
use App\Services\NoteSharingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

final class NoteShareController extends Controller
{
    public function __construct(private readonly NoteSharingService $sharingService)
    {
    }

    public function index(Request $request, string $note): AnonymousResourceCollection
    {
        $ownedNote = $this->ownedNote($request, $note);
        Gate::authorize('viewShares', $ownedNote);

        return ShareResource::collection($ownedNote->shares()->latest()->get());
    }

    public function store(ShareRequest $request, string $note): JsonResponse
    {
        $ownedNote = $this->ownedNote($request, $note);
        Gate::authorize('share', $ownedNote);

        $share = $this->sharingService->create(
            note: $ownedNote,
            owner: $request->user(),
            email: $request->validated('email'),
        );

        return (new ShareResource($share))->response()->setStatusCode(201);
    }

    public function destroy(Request $request, string $note, string $share): Response
    {
        $ownedNote = $this->ownedNote($request, $note);
        Gate::authorize('revokeShare', $ownedNote);

        $shareId = $this->positiveIntId($share);
        if ($shareId === null) {
            abort(404);
        }

        $ownedShare = $ownedNote->shares()->findOrFail($shareId);
        $this->sharingService->revoke($ownedShare);

        return response()->noContent();
    }
}
