<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserPreferenceResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'theme' => $this->theme,
            'accent' => $this->accent,
            'font' => $this->font,
            'compact' => (bool) $this->compact,
            'view_mode' => $this->view_mode,
            'sidebar_collapsed' => (bool) $this->sidebar_collapsed,
            'reminders_enabled' => (bool) $this->reminders_enabled,
        ];
    }
}
