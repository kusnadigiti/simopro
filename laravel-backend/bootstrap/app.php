<?php

// Auto-create essential writable directories if they are missing or not writable
$basePath = dirname(__DIR__);
$writablePaths = [
    $basePath . '/bootstrap/cache',
    $basePath . '/storage',
    $basePath . '/storage/app',
    $basePath . '/storage/app/public',
    $basePath . '/storage/framework',
    $basePath . '/storage/framework/cache',
    $basePath . '/storage/framework/cache/data',
    $basePath . '/storage/framework/sessions',
    $basePath . '/storage/framework/views',
    $basePath . '/storage/logs',
];

foreach ($writablePaths as $path) {
    if (!is_dir($path)) {
        @mkdir($path, 0777, true);
    }
    if (is_dir($path) && !is_writable($path)) {
        @chmod($path, 0777);
    }
}

// Auto-copy .env.example to .env if missing
if (!file_exists($basePath . '/.env') && file_exists($basePath . '/.env.example')) {
    @copy($basePath . '/.env.example', $basePath . '/.env');
}

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        //
    })
    ->withExceptions(function (Exceptions $exceptions) {
        //
    })->create();
