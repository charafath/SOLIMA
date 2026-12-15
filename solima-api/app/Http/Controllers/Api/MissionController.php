<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Mission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MissionController extends Controller
{
    public function index(): JsonResponse
    {
        $missions = Mission::with(['volunteers:id,full_name,profession,email'])
            ->withCount('beneficiaries')
            ->orderByDesc('starts_on')
            ->get();

        return response()->json($missions);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:180'],
            'location' => ['required', 'string', 'max:120'],
            'host_structure' => ['nullable', 'string', 'max:180'],
            'starts_on' => ['required', 'date'],
            'ends_on' => ['required', 'date', 'after_or_equal:starts_on'],
            'status' => ['required', 'in:planned,ongoing,done'],
            'summary' => ['nullable', 'string', 'max:3000'],
            'is_public' => ['boolean'],
        ]);

        $mission = Mission::create($data);
        return response()->json($mission, 201);
    }

    public function assignVolunteer(Request $request, Mission $mission): JsonResponse
    {
        $data = $request->validate([
            'volunteer_application_id' => ['required', 'integer', 'exists:volunteer_applications,id'],
            'role' => ['nullable', 'string', 'max:40'],
            'visa_status' => ['nullable', 'in:pending,approved,not_required'],
            'mission_order_issued' => ['boolean'],
        ]);

        $mission->volunteers()->syncWithoutDetaching([
            $data['volunteer_application_id'] => [
                'role' => $data['role'] ?? null,
                'visa_status' => $data['visa_status'] ?? 'pending',
                'mission_order_issued' => $data['mission_order_issued'] ?? false,
            ],
        ]);

        return response()->json($mission->load('volunteers:id,full_name,profession,email'));
    }
}
