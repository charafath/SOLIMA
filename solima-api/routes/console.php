<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Alertes de péremption / seuils critiques : chaque matin (nécessite `php artisan schedule:run` chaque minute via cron).
Schedule::command('stock:alerts')->dailyAt('07:00')->withoutOverlapping();
