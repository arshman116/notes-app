<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PreferenceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'theme' => ['sometimes', 'string', Rule::in(['system', 'light', 'dark'])],
            'accent' => ['sometimes', 'string', Rule::in(['forest', 'sage', 'sky', 'amber', 'violet', 'rose'])],
            'font' => ['sometimes', 'string', Rule::in(['inter', 'serif', 'mono'])],
            'compact' => ['sometimes', 'boolean'],
            'view_mode' => ['sometimes', 'string', Rule::in(['grid', 'list'])],
            'sidebar_collapsed' => ['sometimes', 'boolean'],
            'reminders_enabled' => ['sometimes', 'boolean'],
        ];
    }
}
