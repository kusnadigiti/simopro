<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Program;
use Illuminate\Support\Facades\Validator;

class ProgramController extends Controller
{
    /**
     * Get list of Programs.
     */
    public function index()
    {
        $programs = Program::orderBy('no', 'asc')->get();
        return response()->json($programs);
    }

    /**
     * Store new Program.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'komponen' => 'required|string',
            'program' => 'required|string',
            'kegiatan' => 'required|string',
            'indikator' => 'required|string',
            'no' => 'nullable|integer',
            'targets_data' => 'nullable|array',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => $validator->errors()->first()], 422);
        }

        // Get max serial no if not provided
        $no = $request->no;
        if (is_null($no)) {
            $no = Program::max('no') + 1;
        }

        $program = Program::create([
            'no' => $no,
            'komponen' => $request->komponen,
            'program' => $request->program,
            'kegiatan' => $request->kegiatan,
            'indikator' => $request->indikator,
            'targets_data' => $request->targets_data ?? [],
        ]);

        return response()->json($program, 201);
    }

    /**
     * Update dynamic Target Data inside Program.
     */
    public function update(Request $request, $id)
    {
        $program = Program::find($id);
        if (!$program) {
            return response()->json(['error' => 'Program tidak ditemukan'], 404);
        }

        $program->update($request->only([
            'komponen',
            'program',
            'kegiatan',
            'indikator',
            'targets_data',
            'no'
        ]));

        return response()->json($program);
    }

    /**
     * Delete Program.
     */
    public function destroy($id)
    {
        $program = Program::find($id);
        if (!$program) {
            return response()->json(['error' => 'Program tidak ditemukan'], 404);
        }

        $program->delete();
        return response()->json(['success' => true]);
    }
}
