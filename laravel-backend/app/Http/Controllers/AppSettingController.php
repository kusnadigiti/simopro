<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\AppSetting;
use Illuminate\Support\Facades\Validator;

class AppSettingController extends Controller
{
    /**
     * Get app settings by key.
     */
    public function show($id)
    {
        $setting = AppSetting::find($id);
        if (!$setting) {
            // Return default
            return response()->json([
                'id' => $id,
                'data' => [
                    'years' => ['2026', '2027', '2028', '2029']
                ]
            ]);
        }

        return response()->json($setting);
    }

    /**
     * Update/Create App Settings.
     */
    public function update(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'data' => 'required|array',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => $validator->errors()->first()], 422);
        }

        $setting = AppSetting::updateOrCreate(
            ['id' => $id],
            ['data' => $request->data]
        );

        return response()->json($setting);
    }
}
