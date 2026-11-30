<?php

namespace App\Policies;

use App\Models\Note;
use App\Models\User;

class NotePolicy
{
    public function view(User $user, Note $note): bool
    {
        return $note->user_id === $user->id;
    }

    public function update(User $user, Note $note): bool
    {
        return $this->view($user, $note);
    }

    public function delete(User $user, Note $note): bool
    {
        return $this->view($user, $note);
    }

    public function viewShares(User $user, Note $note): bool
    {
        return $this->view($user, $note);
    }

    public function share(User $user, Note $note): bool
    {
        return $this->view($user, $note);
    }

    public function revokeShare(User $user, Note $note): bool
    {
        return $this->view($user, $note);
    }

    public function archive(User $user, Note $note): bool
    {
        return $this->view($user, $note);
    }

    public function restore(User $user, Note $note): bool
    {
        return $this->view($user, $note);
    }

    public function link(User $user, Note $note): bool
    {
        return $this->view($user, $note);
    }

    public function unlink(User $user, Note $note): bool
    {
        return $this->view($user, $note);
    }

    public function related(User $user, Note $note): bool
    {
        return $this->view($user, $note);
    }
}
