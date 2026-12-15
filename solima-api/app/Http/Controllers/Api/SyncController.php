<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Beneficiary;
use App\Models\StockLot;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SyncController extends Controller
{
    /**
     * Réception du lot de saisies faites hors-ligne (PWA / Dexie).
     * Chaque enregistrement porte un client_uuid généré sur l'appareil :
     * rejouer la synchronisation ne crée jamais de doublon (idempotence).
     * La réponse liste les uuid acceptés : le client ne supprime de sa file locale que ceux-là.
     */
    public function push(Request $request): JsonResponse
    {
        $payload = $request->validate([
            'beneficiaries' => ['array', 'max:200'],
            'beneficiaries.*.client_uuid' => ['required', 'uuid'],
            'beneficiaries.*.patient_code' => ['required', 'string', 'max:20'],
            'beneficiaries.*.mission_id' => ['nullable', 'integer', 'exists:missions,id'],
            'beneficiaries.*.age' => ['nullable', 'integer', 'between:0,120'],
            'beneficiaries.*.sex' => ['nullable', 'in:M,F'],
            'beneficiaries.*.host_structure' => ['nullable', 'string', 'max:160'],
            'beneficiaries.*.diagnosis' => ['nullable', 'string', 'max:2000'],
            'beneficiaries.*.care_acts' => ['nullable', 'string', 'max:2000'],
            'beneficiaries.*.medical_referral' => ['nullable', 'string', 'max:2000'],
            'beneficiaries.*.recorded_at' => ['nullable', 'date'],
            'movements' => ['array', 'max:500'],
            'movements.*.client_uuid' => ['required', 'uuid'],
            'movements.*.stock_lot_id' => ['required', 'integer', 'exists:stock_lots,id'],
            'movements.*.mission_id' => ['nullable', 'integer', 'exists:missions,id'],
            'movements.*.direction' => ['required', 'in:in,out'],
            'movements.*.quantity' => ['required', 'integer', 'min:1'],
            'movements.*.note' => ['nullable', 'string', 'max:255'],
            'movements.*.recorded_at' => ['nullable', 'date'],
        ]);

        $user = $request->user();
        $acceptedBeneficiaries = [];
        $acceptedMovements = [];

        DB::transaction(function () use ($payload, $user, &$acceptedBeneficiaries, &$acceptedMovements) {
            foreach ($payload['beneficiaries'] ?? [] as $row) {
                Beneficiary::firstOrCreate(
                    ['client_uuid' => $row['client_uuid']],
                    $row + ['recorded_by' => $user->id]
                );
                $acceptedBeneficiaries[] = $row['client_uuid'];
            }

            foreach ($payload['movements'] ?? [] as $row) {
                $existing = StockMovement::where('client_uuid', $row['client_uuid'])->exists();
                if (! $existing) {
                    $lot = StockLot::lockForUpdate()->findOrFail($row['stock_lot_id']);
                    $delta = $row['direction'] === 'in' ? $row['quantity'] : -$row['quantity'];
                    // Une sortie ne peut pas rendre le lot négatif
                    if ($lot->quantity + $delta < 0) {
                        continue;   // non accepté : le client le garde et l'affiche en conflit
                    }
                    $lot->increment('quantity', $delta);
                    StockMovement::create($row + ['recorded_by' => $user->id]);
                }
                $acceptedMovements[] = $row['client_uuid'];
            }
        });

        return response()->json([
            'accepted_beneficiaries' => $acceptedBeneficiaries,
            'accepted_movements' => $acceptedMovements,
            'server_time' => now()->toIso8601String(),
        ]);
    }
}
