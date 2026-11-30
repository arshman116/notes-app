<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class EnsureJson
{
    /**
     * Force JSON responses so unauthenticated API requests never receive an
     * HTML redirect to a login page that does not exist in this API-only app.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $request->headers->set('Accept', 'application/json');

        return $next($request);
    }
}
