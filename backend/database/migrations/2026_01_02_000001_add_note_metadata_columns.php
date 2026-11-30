<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('notes', function (Blueprint $table): void {
            // New columns get safe defaults so existing rows are backfilled
            // during the additive migration without an application rewrite.
            $table->string('type', 32)->default('general');
            $table->boolean('is_pinned')->default(false);
            $table->boolean('is_favourite')->default(false);
            $table->boolean('is_archived')->default(false);
            $table->timestampTz('reminder_at')->nullable();
            $table->string('template_key', 32)->nullable();
            $table->date('daily_date')->nullable();
            $table->timestampTz('last_accessed_at')->nullable();

            $table->index(['user_id', 'type'], 'notes_user_id_type_index');
            $table->index(['user_id', 'is_pinned'], 'notes_user_id_is_pinned_index');
            $table->index(['user_id', 'is_favourite'], 'notes_user_id_is_favourite_index');
            $table->index(['user_id', 'is_archived'], 'notes_user_id_is_archived_index');
            $table->index(['user_id', 'reminder_at'], 'notes_user_id_reminder_at_index');

            // PostgreSQL permits multiple NULL values in a unique index, so
            // ordinary notes remain unrestricted while daily notes are unique.
            $table->unique(['user_id', 'daily_date'], 'notes_user_id_daily_date_unique');
        });
    }

    public function down(): void
    {
        Schema::table('notes', function (Blueprint $table): void {
            $table->dropUnique('notes_user_id_daily_date_unique');
            $table->dropIndex('notes_user_id_reminder_at_index');
            $table->dropIndex('notes_user_id_is_archived_index');
            $table->dropIndex('notes_user_id_is_favourite_index');
            $table->dropIndex('notes_user_id_is_pinned_index');
            $table->dropIndex('notes_user_id_type_index');

            $table->dropColumn([
                'last_accessed_at',
                'daily_date',
                'template_key',
                'reminder_at',
                'is_archived',
                'is_favourite',
                'is_pinned',
                'type',
            ]);
        });
    }
};
