<?php

namespace App\Services;

use App\Models\Note;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Support\Collection;

final class TagService
{
    /** @param array<int, mixed> $names */
    public function normalize(array $names): array
    {
        return collect($this->normalizeForValidation($names))
            ->filter(static fn (string $name): bool => $name !== '')
            ->unique()
            ->values()
            ->all();
    }

    /**
     * Normalises casing and whitespace while preserving invalid entries so
     * FormRequest validation can report them back to the client.
     *
     * @param array<int, mixed> $names
     */
    public function normalizeForValidation(array $names): array
    {
        return collect($names)
            ->map(static fn (mixed $name): string => mb_strtolower(trim(preg_replace('/\s+/u', ' ', (string) $name) ?? '')))
            ->values()
            ->all();
    }

    /** @param array<int, mixed> $names */
    public function sync(Note $note, User $user, array $names): void
    {
        $ids = collect($this->normalize($names))
            ->map(static fn (string $name): int => (int) $user->tags()->firstOrCreate(['name' => $name])->id)
            ->all();

        $note->tags()->sync($ids);
    }

    /** @return Collection<int, Tag> */
    public function usedBy(User $user): Collection
    {
        return $user->tags()
            ->whereHas('notes')
            ->orderBy('name')
            ->get();
    }
}
