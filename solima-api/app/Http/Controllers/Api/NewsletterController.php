<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\SolimaMails;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

/** Abonnement aux actualités : consentement explicite + double opt-in + désinscription en un clic. */
class NewsletterController extends Controller
{
    public function subscribe(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email', 'max:160'],
            'consent' => ['accepted'],
        ]);
        $email = strtolower(trim($data['email']));

        $subscriber = NewsletterSubscriber::firstOrNew(['email' => $email]);
        $alreadyActive = $subscriber->exists && $subscriber->confirmed_at && ! $subscriber->unsubscribed_at;

        if (! $alreadyActive) {
            $subscriber->fill([
                'token' => Str::random(48),
                'consented_at' => now(),
                'confirmed_at' => null,
                'unsubscribed_at' => null,
            ])->save();
            Mail::to($email)->queue(SolimaMails::newsletterConfirm($subscriber));
        }

        // Même réponse dans tous les cas : on ne révèle pas si une adresse est déjà inscrite.
        return response()->json(['message' => 'Un e-mail de confirmation vient de vous être envoyé.'], 202);
    }

    public function confirm(Request $request): JsonResponse
    {
        $subscriber = $this->find($request);
        $subscriber->update(['confirmed_at' => $subscriber->confirmed_at ?? now(), 'unsubscribed_at' => null]);

        return response()->json(['message' => 'Inscription confirmée : vous recevrez nos prochaines actualités.']);
    }

    public function unsubscribe(Request $request): JsonResponse
    {
        $subscriber = $this->find($request);
        $subscriber->update(['unsubscribed_at' => $subscriber->unsubscribed_at ?? now()]);

        return response()->json(['message' => 'Vous êtes désinscrit(e) : vous ne recevrez plus nos actualités.']);
    }

    /** Jeton dans le corps (page /newsletter) ou dans l'URL (désinscription en un clic de la messagerie). */
    private function find(Request $request): NewsletterSubscriber
    {
        $token = (string) ($request->input('token') ?? $request->query('token'));
        abort_if(strlen($token) !== 48, 404, 'Lien invalide ou expiré.');

        return NewsletterSubscriber::where('token', $token)->firstOr(fn () => abort(404, 'Lien invalide ou expiré.'));
    }
}
