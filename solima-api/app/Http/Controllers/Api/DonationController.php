<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Donation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DonationController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Donation::latest()->paginate(30));
    }

    public function store(Request $request): JsonResponse
    {
        // Ne jamais créer une transaction en attente sans initier un vrai paiement auprès d'un opérateur.
        return response()->json([
            'message' => 'Les paiements en ligne SOLIMA ne sont pas encore configurés. Aucun don n’a été débité.',
        ], 503);
    }

    public function show(string $reference): JsonResponse
    {
        $donation = Donation::where('reference', $reference)->firstOrFail();

        return response()->json([
            'reference' => $donation->reference,
            'status' => $donation->status,
            'amount' => $donation->amount,
            'currency' => $donation->currency,
            'paid_at' => $donation->paid_at?->toIso8601String(),
        ]);
    }
}
