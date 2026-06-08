<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProgramCategoryController;
use App\Http\Controllers\ProgramController;
use App\Http\Controllers\TargetController;
use App\Http\Controllers\AppSettingController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Di sini adalah tempat pendaftaran rute API untuk aplikasi Anda.
| Rute ini akan dimuat oleh RouteServiceProvider dan semuanya akan
| masuk ke kelompok middleware "api".
|
*/

// Authentication Routes
Route::post('/login', [AuthController::class, 'login']);
Route::get('/session', [AuthController::class, 'session']);
Route::post('/logout', [AuthController::class, 'logout']);

// Program Categories
Route::get('/categories', [ProgramCategoryController::class, 'index']);
Route::post('/categories', [ProgramCategoryController::class, 'store']);
Route::delete('/categories/{id}', [ProgramCategoryController::class, 'destroy']);

// Programs (RKJM)
Route::get('/programs', [ProgramController::class, 'index']);
Route::post('/programs', [ProgramController::class, 'store']);
Route::put('/programs/{id}', [ProgramController::class, 'update']);
Route::delete('/programs/{id}', [ProgramController::class, 'destroy']);

// Targets Metrics
Route::get('/targets', [TargetController::class, 'index']);
Route::post('/targets', [TargetController::class, 'store']);
Route::put('/targets/{id}', [TargetController::class, 'update']);
Route::delete('/targets/{id}', [TargetController::class, 'destroy']);

// General App Settings
Route::get('/settings/{id}', [AppSettingController::class, 'show']);
Route::put('/settings/{id}', [AppSettingController::class, 'update']);
