<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function show(Request $request)
    {
        return response()->json($request->user()->shop);
    }

    public function update(Request $request)
    {
        $shop = $request->user()->shop;
        $data = $request->validate([
            'nom' => 'sometimes|required|string|max:255',
            'proprietaire' => 'sometimes|required|string|max:255',
            'telephone' => 'nullable|string|max:50',
            'adresse' => 'nullable|string|max:255',
            'ville' => 'nullable|string|max:255',
        ]);
        $shop->update($data);
        return response()->json($shop->fresh());
    }
}
