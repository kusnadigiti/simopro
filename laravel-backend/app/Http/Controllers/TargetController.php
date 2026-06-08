<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Target;
use Illuminate\Support\Facades\Validator;

class TargetController extends Controller
{
    /**
     * Get list of Targets.
     */
    public function index()
    {
        // Eager loaded with relationship automatically due to inside protected $with in Model
        $targets = Target::orderBy('created_at', 'desc')->get();
        return response()->json($targets);
    }

    /**
     * Store new Target/Metric.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'program_id' => 'required|uuid|exists:programs,id',
            'metric' => 'required|string',
            'progress' => 'required|integer',
            'expected' => 'required|integer',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => $validator->errors()->first()], 422);
        }

        $target = Target::create([
            'program_id' => $request->program_id,
            'metric' => $request->metric,
            'progress' => $request->progress,
            'expected' => $request->expected,
        ]);

        // Reload relationships for return
        $target->load('programs');

        return response()->json($target, 201);
    }

    /**
     * Update Target progress or values.
     */
    public function update(Request $request, $id)
    {
        $target = Target::find($id);
        if (!$target) {
            return response()->json(['error' => 'Target tidak ditemukan'], 404);
        }

        $target->update($request->only([
            'metric',
            'progress',
            'expected',
            'program_id'
        ]));

        $target->load('programs');

        return response()->json($target);
    }

    /**
     * Delete Target.
     */
    public function destroy($id)
    {
        $target = Target::find($id);
        if (!$target) {
            return response()->json(['error' => 'Target tidak ditemukan'], 404);
        }

        $target->delete();
        return response()->json(['success' => true]);
    }
}
