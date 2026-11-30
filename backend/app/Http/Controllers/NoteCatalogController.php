<?php

namespace App\Http\Controllers;

use App\Services\NoteCatalog;
use Illuminate\Http\JsonResponse;

final class NoteCatalogController extends Controller
{
    public function __construct(private readonly NoteCatalog $catalog)
    {
    }

    public function types(): JsonResponse
    {
        return response()->json(['data' => $this->catalog->types()]);
    }

    public function templates(): JsonResponse
    {
        return response()->json(['data' => $this->catalog->templates()]);
    }
}
