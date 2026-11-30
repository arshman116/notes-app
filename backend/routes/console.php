<?php
use Illuminate\Support\Facades\Artisan;
Artisan::command('notes:health', fn () => $this->comment('Notes API is ready.'));
