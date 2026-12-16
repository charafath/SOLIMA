<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Donation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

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

    /** Promesse de don sans paiement en ligne : SOLIMA recontacte le donateur, rien n'est débité. */
    public function pledge(Request $request): JsonResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'integer', 'min:500', 'max:100000000'],
            'donor_name' => ['required', 'string', 'max:120'],
            'donor_email' => ['required', 'email', 'max:160'],
            'donor_phone' => ['nullable', 'string', 'max:30', 'required_with:operator'],
            'consent_given' => ['accepted'],
            // Paiement Mobile Money direct : uniquement un opérateur activé par l’administration.
            'operator' => ['nullable', Rule::exists('payment_methods', 'operator')->where('enabled', true)],
        ], ['donor_phone.required_with' => 'Indiquez le numéro de téléphone qui va payer.', 'operator.exists' => 'Ce moyen de paiement n’est pas disponible.']);

        $operator = $data['operator'] ?? null;
        unset($data['operator']);
        $donation = Donation::create($data + [
            'reference' => (string) Str::uuid(),
            'provider' => $operator ?? 'promesse',
            'currency' => 'XOF',
            'status' => 'pledged',
            'consent_given' => true,
        ]);

        return response()->json([
            'reference' => $donation->reference,
            'message' => $operator
                ? 'Merci ! Votre don est enregistré : finalisez le paiement sur votre téléphone. Notre trésorerie le confirmera dès réception.'
                : 'Merci ! Votre promesse de don est enregistrée : notre trésorerie vous recontacte pour finaliser votre don.',
        ], 201);
    }

    /** Trésorerie : une promesse est confirmée (fonds reçus) ou annulée. */
    public function settle(Request $request, Donation $donation): JsonResponse
    {
        $data = $request->validate(['status' => ['required', 'in:approved,canceled']]);
        abort_unless($donation->status === 'pledged', 422, 'Seules les promesses en attente peuvent être traitées.');

        $donation->update([
            'status' => $data['status'],
            'paid_at' => $data['status'] === 'approved' ? now() : null,
        ]);

        return response()->json($donation->only(['id', 'reference', 'status', 'paid_at']));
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
