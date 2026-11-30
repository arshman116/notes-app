<?php

namespace App\Http\Resources;

use App\Services\NoteContentService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class NoteResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        /** @var array<string, mixed>|null $content */
        $content = $this->content;
        $stats = (new NoteContentService())->checklistStats($content ?? []);

        return [
            'id' => $this->id,
            'title' => $this->title,
            'content' => $content ?? ['type' => 'doc', 'content' => [['type' => 'paragraph']]],
            'content_text' => $this->content_text,
            'tags' => $this->whenLoaded('tags', fn () => $this->tags->pluck('name')->values()->all()),
            'type' => $this->type,
            'is_pinned' => (bool) $this->is_pinned,
            'is_favourite' => (bool) $this->is_favourite,
            'is_archived' => (bool) $this->is_archived,
            'reminder_at' => $this->reminder_at?->toIso8601String(),
            'template_key' => $this->template_key,
            'daily_date' => $this->daily_date?->toDateString(),
            'last_accessed_at' => $this->last_accessed_at?->toIso8601String(),
            'checklist_total' => $stats['total'],
            'checklist_completed' => $stats['completed'],
            'linked_notes' => $this->whenLoaded('linkedNotes', fn () => $this->linkedNotes
                ->where('user_id', $request->user()?->id)
                ->map(fn ($note): array => [
                    'id' => $note->id,
                    'title' => $note->title,
                    'type' => $note->type,
                ])
                ->values()
                ->all()),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
