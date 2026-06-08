<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'message' => 'Backend API Pelaporan Ketercapaian Laravel Running',
        'status' => 'active'
    ]);
});
