<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Beneficiary;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BeneficiaryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $canViewIdentity = $user->hasAnyRole(['Super-Admin', 'Personnel Médical']);

        $query = Beneficiary::query()->latest('recorded_at');
        if ($canViewIdentity) {
            $query->with('identity');
        }

        $items = $query->paginate(30)->through(function (Beneficiary $b) use ($canViewIdentity) {
            return [
                'id' => $b->id,
                'client_uuid' => $b->client_uuid,
                'patient_code' => $b->patient_code,
                'mission_id' => $b->mission_id,
                'age' => $b->age,
                'sex' => $b->sex,
                'host_structure' => $b->host_structure,
                'diagnosis' => $b->diagnosis,
                'care_acts' => $b->care_acts,
                'medical_referral' => $b->medical_referral,
                'recorded_at' => $b->recorded_at?->toIso8601String(),
                'identity' => ($canViewIdentity && $b->identity) ? [
                    'full_name' => $b->identity->full_name,
                    'phone' => $b->identity->phone,
                ] : null,
            ];
        });

        return response()->json($items);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'client_uuid' => ['nullable', 'uuid'],
            'patient_code' => ['required', 'string', 'max:20', 'unique:beneficiaries,patient_code'],
            'mission_id' => ['nullable', 'integer', 'exists:missions,id'],
            'age' => ['nullable', 'integer', 'between:0,120'],
            'sex' => ['nullable', 'in:M,F'],
            'host_structure' => ['nullable', 'string', 'max:160'],
            'diagnosis' => ['nullable', 'string', 'max:2000'],
            'care_acts' => ['nullable', 'string', 'max:2000'],
            'medical_referral' => ['nullable', 'string', 'max:2000'],
            'full_name' => ['nullable', 'string', 'max:160'],
            'phone' => ['nullable', 'string', 'max:40'],
        ]);

        $beneficiary = DB::transaction(function () use ($data, $request) {
            $b = Beneficiary::create([
                'client_uuid' => $data['client_uuid'] ?? (string) Str::uuid(),
                'patient_code' => $data['patient_code'],
                'mission_id' => $data['mission_id'] ?? null,
                'age' => $data['age'] ?? null,
                'sex' => $data['sex'] ?? null,
                'host_structure' => $data['host_structure'] ?? null,
                'diagnosis' => $data['diagnosis'] ?? null,
                'care_acts' => $data['care_acts'] ?? null,
                'medical_referral' => $data['medical_referral'] ?? null,
                'recorded_by' => $request->user()->id,
                'recorded_at' => now(),
            ]);

            if (! empty($data['full_name'])) {
                $b->identity()->create([
                    'full_name' => $data['full_name'],
                    'phone' => $data['phone'] ?? null,
                ]);
            }

            return $b;
        });

        return response()->json(['id' => $beneficiary->id, 'patient_code' => $beneficiary->patient_code], 201);
    }
}
