<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class ProgramCategory extends Model
{
    use HasUuids;

    protected $table = 'program_categories';

    protected $fillable = [
        'name',
        'description',
    ];

    public $timestamps = true;
}
