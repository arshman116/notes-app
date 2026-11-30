<?php

namespace App\Http\Requests;

use App\Services\NoteCatalog;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class NoteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('title'))) {
            $this->merge(['title' => trim($this->input('title'))]);
        }

        if (is_array($this->input('tags'))) {
            // Normalise case and whitespace but keep invalid entries so the
            // validation rules can reject them instead of silently dropping them.
            $this->merge([
                'tags' => collect($this->input('tags'))
                    ->map(static fn (mixed $name): mixed => is_string($name)
                        ? mb_strtolower(trim(preg_replace('/\s+/u', ' ', $name) ?? ''))
                        : $name)
                    ->values()
                    ->all(),
            ]);
        }
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $catalog = new NoteCatalog();

        $dailyDateRule = Rule::unique('notes', 'daily_date')
            ->where(fn ($query) => $query->where('user_id', $this->user()?->id));

        if (! $this->isMethod('post') && $this->route('note') !== null) {
            $dailyDateRule->ignore($this->route('note'));
        }

        return [
            'title' => [
                $this->isMethod('post') ? 'required' : 'sometimes',
                'string',
                'min:1',
                'max:255',
            ],
            'content' => ['sometimes', 'nullable', 'array'],
            'tags' => ['sometimes', 'array', 'max:30'],
            'tags.*' => ['required', 'string', 'min:1', 'max:30'],
            'type' => ['sometimes', 'string', Rule::in($catalog->typeKeys())],
            'is_pinned' => ['sometimes', 'boolean'],
            'is_favourite' => ['sometimes', 'boolean'],
            'is_archived' => ['sometimes', 'boolean'],
            'reminder_at' => [
                'sometimes',
                'nullable',
                'date',
                'regex:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/',
            ],
            'template_key' => ['sometimes', 'nullable', 'string', Rule::in($catalog->templateKeys())],
            'daily_date' => ['sometimes', 'nullable', 'date_format:Y-m-d', $dailyDateRule],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'title.required' => 'A title is required.',
            'title.max' => 'The title may not be longer than 255 characters.',
            'tags.max' => 'A note may have at most 30 tags.',
            'tags.*.max' => 'Each tag may not be longer than 30 characters.',
            'type.in' => 'The selected note type is invalid.',
            'template_key.in' => 'The selected template is invalid.',
            'reminder_at.regex' => 'The reminder must be a valid ISO datetime.',
            'daily_date.date_format' => 'The daily date must use the YYYY-MM-DD format.',
            'daily_date.unique' => 'A daily note already exists for this date.',
        ];
    }
}
