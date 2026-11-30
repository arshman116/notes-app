<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_preferences', function (Blueprint $table): void {
            $table->foreignId('user_id')->primary()->constrained()->cascadeOnDelete();
            $table->string('theme', 32)->default('system');
            $table->string('accent', 32)->default('forest');
            $table->string('font', 32)->default('inter');
            $table->boolean('compact')->default(false);
            $table->string('view_mode', 32)->default('grid');
            $table->boolean('sidebar_collapsed')->default(false);
            $table->boolean('reminders_enabled')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_preferences');
    }
};
