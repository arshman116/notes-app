<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Deliberately exposes only the title and rich-text content of a shared note.
 * No owner, tag, identifier or timestamp information leaves this endpoint.
 */
class SharedNoteResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'title' => $this->title,
            'content' => $this->content ?? ['type' => 'doc', 'content' => [['type' => 'paragraph']]],
        ];
    }
}
