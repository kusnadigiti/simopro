<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\ProgramCategory;
use Illuminate\Support\Facades\Validator;

class ProgramCategoryController extends Controller
{
    /**
     * Get list of Categories.
     */
    public function index()
    {
        $categories = ProgramCategory::orderBy('name', 'asc')->get();
        return response()->json($categories);
    }

    /**
     * Store new Category.
     */
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => $validator->errors()->first()], 422);
        }

        $category = ProgramCategory::create([
            'name' => $request->name,
            'description' => $request->description,
        ]);

        return response()->json($category, 201);
    }

    /**
     * Delete Category.
     */
    public function destroy($id)
    {
        $category = ProgramCategory::find($id);
        if (!$category) {
            return response()->json(['error' => 'Kategori tidak ditemukan'], 404);
        }

        $category->delete();
        return response()->json(['success' => true]);
    }
}
