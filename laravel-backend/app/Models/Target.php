<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class Target extends Model
{
    use HasUuids;

    protected $table = 'targets';

    protected $fillable = [
        'program_id',
        'metric',
        'progress',
        'expected',
    ];

    protected $casts = [
        'progress' => 'integer',
        'expected' => 'integer',
    ];

    public $timestamps = true;

    // Load relationship automatically during queries
    protected $with = ['programs'];

    /**
     * Relationship: Target belongs to Program.
     * Singular name to match Supabase's auto join schema returned as 'programs' in queries.
     */
    public function programs()
    {
        return $this->belongsTo(Program::class, 'program_id');
    }
}
