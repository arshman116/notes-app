<?php

namespace App\Policies;

use App\Models\User;
use App\Models\UserPreference;

class UserPreferencePolicy
{
    public function view(User $user, UserPreference $preferences): bool
    {
        return $preferences->user_id === $user->id;
    }

    public function update(User $user, UserPreference $preferences): bool
    {
        return $this->view($user, $preferences);
    }
}
