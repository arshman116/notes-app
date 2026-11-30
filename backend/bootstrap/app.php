<?php

use App\Http\Middleware\EnsureJson;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();

        // Run before auth/throttle so every API failure is rendered as JSON.
        $middleware->api(prepend: [EnsureJson::class]);

        // This is an API-only application; there is no login page to redirect to.
        $middleware->redirectGuestsTo(fn () => null);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // API errors are always rendered as JSON because EnsureJson sets the
        // Accept header on every /api request, including auth failures.
    })
    ->create();
