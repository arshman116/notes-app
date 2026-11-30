<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserPreference extends Model
{
    protected $primaryKey = 'user_id';

    public $incrementing = false;

    protected $keyType = 'int';

    protected $fillable = [
        'user_id',
        'theme',
        'accent',
        'font',
        'compact',
        'view_mode',
        'sidebar_collapsed',
        'reminders_enabled',
    ];

    protected function casts(): array
    {
        return [
            'compact' => 'boolean',
            'sidebar_collapsed' => 'boolean',
            'reminders_enabled' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
