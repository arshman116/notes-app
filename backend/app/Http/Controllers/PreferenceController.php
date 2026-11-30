<?php

namespace App\Http\Controllers;

use App\Http\Requests\PreferenceRequest;
use App\Http\Resources\UserPreferenceResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

final class PreferenceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $preferences = $request->user()->getOrCreatePreferences();
        Gate::authorize('view', $preferences);

        // Lazily creating a row must not make the first read look like a create.
        return (new UserPreferenceResource($preferences))->response()->setStatusCode(200);
    }

    public function update(PreferenceRequest $request): JsonResponse
    {
        $preferences = $request->user()->getOrCreatePreferences();
        Gate::authorize('update', $preferences);

        $preferences->update($request->validated());

        return (new UserPreferenceResource($preferences->refresh()))->response()->setStatusCode(200);
    }
}
