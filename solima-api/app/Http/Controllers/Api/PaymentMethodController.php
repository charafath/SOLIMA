<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** Moyens de paiement Mobile Money direct : réglés par l'administration, lus par le formulaire de don. */
class PaymentMethodController extends Controller
{
    public const LABELS = ['mtn' => 'MTN Mobile Money', 'moov' => 'Moov Money', 'celtiis' => 'Celtiis Cash'];
    private const FIELDS = ['operator', 'enabled', 'number', 'holder', 'instructions', 'ussd_template'];

    public function publicIndex(): JsonResponse
    {
        $rows = DB::table('payment_methods')->where('enabled', true)->whereNotNull('number')->orderBy('id')->get(self::FIELDS)
            ->map(fn ($r) => (array) $r + ['label' => self::LABELS[$r->operator] ?? $r->operator]);

        return response()->json($rows)->header('Cache-Control', 'public, max-age=60');
    }

    public function index(): JsonResponse
    {
        return response()->json(DB::table('payment_methods')->orderBy('id')->get(self::FIELDS)
            ->map(fn ($r) => (array) $r + ['enabled' => (bool) $r->enabled, 'label' => self::LABELS[$r->operator] ?? $r->operator]));
    }

    public function update(Request $request, string $operator): JsonResponse
    {
        abort_unless(isset(self::LABELS[$operator]), 404);

        $data = $request->validate([
            'enabled' => ['required', 'boolean'],
            'number' => ['nullable', 'string', 'max:30', 'required_if:enabled,true'],
            'holder' => ['nullable', 'string', 'max:120', 'required_if:enabled,true'],
            'instructions' => ['nullable', 'string', 'max:1000'],
            // Code USSD : chiffres, * et # uniquement, plus {numero} et {montant}. Jamais le code secret du donateur.
            'ussd_template' => ['required', 'string', 'max:80', 'regex:/^\*[0-9*#]*(\{(numero|montant)\}[0-9*#]*)*$/'],
        ], [
            'number.required_if' => 'Indiquez le numéro officiel avant d’activer l’opérateur.',
            'holder.required_if' => 'Indiquez le nom du titulaire avant d’activer l’opérateur.',
            'ussd_template.regex' => 'Le code doit commencer par * et ne contenir que des chiffres, *, #, {numero} et {montant}.',
        ]);

        if (! empty($data['number'])) {
            $digits = preg_replace('/\D/', '', $data['number']);
            if (strlen($digits) < 8 || strlen($digits) > 15) {
                return response()->json(['message' => 'Numéro invalide : indiquez le numéro tel qu’il se compose sur le téléphone (8 à 15 chiffres).', 'errors' => ['number' => ['Numéro invalide.']]], 422);
            }
            $data['number'] = $digits;
        }

        DB::table('payment_methods')->where('operator', $operator)->update($data + ['updated_at' => now()]);

        return response()->json(['message' => self::LABELS[$operator].' enregistré.']);
    }
}
