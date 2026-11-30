<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class DailyNoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'date' => ['sometimes', 'date_format:Y-m-d', 'before_or_equal:today'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'date.date_format' => 'The date must use the YYYY-MM-DD format.',
            'date.before_or_equal' => 'Daily notes cannot be created for a future date.',
        ];
    }
}
