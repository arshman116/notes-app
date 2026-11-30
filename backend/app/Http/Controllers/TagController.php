<?php

namespace App\Http\Controllers;

use App\Http\Resources\TagResource;
use App\Services\TagService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class TagController extends Controller
{
    public function __construct(private readonly TagService $tagService)
    {
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        return TagResource::collection($this->tagService->usedBy($request->user()));
    }
}
