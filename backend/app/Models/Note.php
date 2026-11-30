<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Note extends Model
{
    protected $fillable = [
        'title',
        'content',
        'content_text',
        'type',
        'is_pinned',
        'is_favourite',
        'is_archived',
        'reminder_at',
        'template_key',
        'daily_date',
        'last_accessed_at',
    ];

    protected function casts(): array
    {
        return [
            'content' => 'array',
            'is_pinned' => 'boolean',
            'is_favourite' => 'boolean',
            'is_archived' => 'boolean',
            'reminder_at' => 'datetime',
            'daily_date' => 'date:Y-m-d',
            'last_accessed_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class, 'note_tag')
            ->withTimestamps();
    }

    public function shares(): HasMany
    {
        return $this->hasMany(NoteShare::class);
    }

    /** Notes this note explicitly links to. */
    public function linkedNotes(): BelongsToMany
    {
        return $this->belongsToMany(
            Note::class,
            'note_links',
            'source_note_id',
            'target_note_id',
        )->withTimestamps();
    }

    /** Notes that explicitly link to this note. */
    public function linkedBy(): BelongsToMany
    {
        return $this->belongsToMany(
            Note::class,
            'note_links',
            'target_note_id',
            'source_note_id',
        )->withTimestamps();
    }
}
