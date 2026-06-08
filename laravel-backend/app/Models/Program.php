<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;

class Program extends Model
{
    use HasUuids;

    protected $table = 'programs';

    protected $fillable = [
        'no',
        'komponen',
        'program',
        'kegiatan',
        'indikator',
        'targets_data', // JSON
    ];

    protected $casts = [
        'targets_data' => 'array',
        'no' => 'integer',
    ];

    public $timestamps = true;

    /**
     * Relationship: Program has many targets/metrics.
     */
    public $appends = ['targets'];

    public function targetsRelation()
    {
        return $this->hasMany(Target::class, 'program_id');
    }

    public function getTargetsAttribute()
    {
        return $this->targetsRelation()->get();
    }
}
