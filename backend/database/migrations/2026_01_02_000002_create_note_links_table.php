<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('note_links', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('source_note_id')->constrained('notes')->cascadeOnDelete();
            $table->foreignId('target_note_id')->constrained('notes')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['source_note_id', 'target_note_id'], 'note_links_pair_unique');
            $table->index('source_note_id', 'note_links_source_note_id_index');
            $table->index('target_note_id', 'note_links_target_note_id_index');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('note_links');
    }
};
