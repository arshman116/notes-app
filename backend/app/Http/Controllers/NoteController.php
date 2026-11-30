<?php

namespace App\Http\Controllers;

use App\Http\Requests\NoteRequest;
use App\Http\Resources\NoteResource;
use App\Services\NoteCatalog;
use App\Services\NoteContentService;
use App\Services\TagService;
use Carbon\Carbon;
use Carbon\Exceptions\InvalidFormatException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

final class NoteController extends Controller
{
    public function __construct(
        private readonly NoteContentService $contentService,
        private readonly TagService $tagService,
        private readonly NoteCatalog $catalog,
    ) {
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = $request->user()->notes()->with('tags');

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $term = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search).'%';
            $query->where(static fn ($builder) => $builder
                ->where('title', 'ilike', $term)
                ->orWhere('content_text', 'ilike', $term));
        }

        $tag = mb_strtolower(trim((string) $request->query('tag', '')));
        if ($tag !== '') {
            $query->whereHas('tags', static fn ($builder) => $builder
                ->where('tags.user_id', $request->user()->id)
                ->where('tags.name', $tag));
        }

        $type = $request->query('type');
        if (is_string($type) && in_array($type, $this->catalog->typeKeys(), true)) {
            $query->where('type', $type);
        }

        // Archived notes are opt-in; every other value behaves like the
        // default and shows only active notes.
        $archived = $this->isEnabled($request->query('archived'));
        $query->where('is_archived', $archived);

        if ($this->isEnabled($request->query('favourite'))) {
            $query->where('is_favourite', true);
        }

        if ($this->isEnabled($request->query('pinned'))) {
            $query->where('is_pinned', true);
        }

        $upcoming = $request->query('reminder') === 'upcoming';
        if ($upcoming) {
            $query->whereNotNull('reminder_at')
                ->where('reminder_at', '>', now());
        }

        $dateField = $request->query('date_field') === 'created_at' ? 'created_at' : 'updated_at';
        $from = $this->parseDateBoundary($request->query('date_from'), false);
        $to = $this->parseDateBoundary($request->query('date_to'), true);

        if ($from !== null) {
            $query->where($dateField, '>=', $from);
        }
        if ($to !== null) {
            $query->where($dateField, '<=', $to);
        }

        $sort = $request->query('sort');
        if (! is_string($sort) || ! in_array($sort, ['updated', 'created', 'title', 'oldest'], true)) {
            $sort = 'updated';
        }

        // Pinned notes lead except in archive, upcoming-reminder and title views.
        if (! $archived && ! $upcoming && $sort !== 'title') {
            $query->orderByDesc('is_pinned');
        }

        if ($upcoming) {
            $query->orderBy('reminder_at')->orderBy('id');
        } elseif ($sort === 'created') {
            $query->orderByDesc('created_at')->orderByDesc('id');
        } elseif ($sort === 'title') {
            $query->orderBy('title')->orderBy('id');
        } elseif ($sort === 'oldest') {
            $query->orderBy('created_at')->orderBy('id');
        } else {
            $query->orderByDesc('updated_at')->orderByDesc('id');
        }

        $perPage = min(max((int) $request->query('per_page', 20), 1), 50);

        return NoteResource::collection($query->paginate($perPage)->withQueryString());
    }

    public function store(NoteRequest $request): JsonResponse
    {
        $data = $request->validated();
        $content = $this->contentService->sanitize($request->input('content'));

        $note = DB::transaction(function () use ($request, $data, $content): \App\Models\Note {
            $note = $request->user()->notes()->create([
                'title' => $data['title'],
                'content' => $content,
                'content_text' => mb_substr($this->contentService->extractText($content), 0, 100_000),
                'type' => $data['type'] ?? 'general',
                'is_pinned' => $data['is_pinned'] ?? false,
                'is_favourite' => $data['is_favourite'] ?? false,
                'is_archived' => $data['is_archived'] ?? false,
                'reminder_at' => $data['reminder_at'] ?? null,
                'template_key' => $data['template_key'] ?? null,
                'daily_date' => $data['daily_date'] ?? null,
            ]);

            $this->tagService->sync($note, $request->user(), $data['tags'] ?? []);

            return $note;
        });

        return (new NoteResource($note->load('tags')))->response()->setStatusCode(201);
    }

    public function show(Request $request, string $id): NoteResource
    {
        $note = $this->ownedNote($request, $id);
        Gate::authorize('view', $note);

        // A read must not bump updated_at: write through a raw query instead.
        DB::table('notes')->where('id', $note->id)->update(['last_accessed_at' => now()]);
        $note->refresh();

        return new NoteResource($note);
    }

    public function update(NoteRequest $request, string $id): NoteResource
    {
        $note = $this->ownedNote($request, $id);
        Gate::authorize('update', $note);

        $data = $request->validated();
        $attributes = [];

        foreach ([
            'title',
            'type',
            'is_pinned',
            'is_favourite',
            'is_archived',
            'reminder_at',
            'template_key',
            'daily_date',
        ] as $field) {
            if (array_key_exists($field, $data)) {
                $attributes[$field] = $data[$field];
            }
        }

        if ($request->has('content')) {
            $content = $this->contentService->sanitize($request->input('content'));
            $attributes['content'] = $content;
            $attributes['content_text'] = mb_substr($this->contentService->extractText($content), 0, 100_000);
        }

        if ($attributes !== []) {
            $note->update($attributes);
        }

        if (array_key_exists('tags', $data)) {
            DB::transaction(fn () => $this->tagService->sync($note, $request->user(), $data['tags']));
        }

        return new NoteResource($note->refresh()->load('tags'));
    }

    public function archive(Request $request, string $id): NoteResource
    {
        $note = $this->ownedNote($request, $id);
        Gate::authorize('archive', $note);

        $note->update(['is_archived' => true]);

        return new NoteResource($note->refresh());
    }

    public function restore(Request $request, string $id): NoteResource
    {
        $note = $this->ownedNote($request, $id);
        Gate::authorize('restore', $note);

        $note->update(['is_archived' => false]);

        return new NoteResource($note->refresh());
    }

    public function destroy(Request $request, string $id): Response
    {
        $note = $this->ownedNote($request, $id);
        Gate::authorize('delete', $note);
        $note->delete();

        return response()->noContent();
    }

    private function isEnabled(mixed $value): bool
    {
        return in_array($value, ['1', 1, true], true);
    }

    private function parseDateBoundary(mixed $value, bool $endOfDay): ?Carbon
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        try {
            $date = preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) === 1
                ? Carbon::createFromFormat('!Y-m-d', $value)
                : Carbon::parse($value);
        } catch (InvalidFormatException) {
            return null;
        }

        return $endOfDay ? $date->endOfDay() : $date->startOfDay();
    }
}
