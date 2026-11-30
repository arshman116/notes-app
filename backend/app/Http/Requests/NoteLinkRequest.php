<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class NoteLinkRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'target_note_id' => [
                'required',
                'integer',
                'min:1',
                Rule::exists('notes', 'id'),
                function (string $attribute, mixed $value, callable $fail): void {
                    if ((int) $this->route('note') === (int) $value) {
                        $fail('A note cannot be linked to itself.');
                    }
                },
            ],
        ];
    }
}
