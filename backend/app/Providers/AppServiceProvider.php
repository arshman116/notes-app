<?php

namespace App\Providers;

use App\Models\Note;
use App\Models\UserPreference;
use App\Policies\NotePolicy;
use App\Policies\UserPreferencePolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Gate::policy(Note::class, NotePolicy::class);
        Gate::policy(UserPreference::class, UserPreferencePolicy::class);
    }
}
