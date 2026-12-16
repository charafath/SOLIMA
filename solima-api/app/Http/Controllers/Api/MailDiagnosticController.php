<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Throwable;

/** Aide l'administration à vérifier l'envoi des e-mails (Brevo) sans jamais exposer le mot de passe SMTP. */
class MailDiagnosticController extends Controller
{
    public function status(): JsonResponse
    {
        $mailer = config('mail.default');
        $smtp = config('mail.mailers.smtp');
        $failed = DB::table('failed_jobs')->orderByDesc('failed_at')->first(['exception', 'failed_at']);

        $problems = [];
        if ($mailer !== 'smtp') $problems[] = "MAIL_MAILER vaut « {$mailer} » : les e-mails ne partent pas. Mettez MAIL_MAILER=smtp dans Render.";
        if ($mailer === 'smtp' && empty($smtp['username'])) $problems[] = 'MAIL_USERNAME est vide (identifiant SMTP Brevo, se termine par @smtp-brevo.com).';
        if ($mailer === 'smtp' && empty($smtp['password'])) $problems[] = 'MAIL_PASSWORD est vide (clé SMTP Brevo, commence par xsmtpsib-).';
        if (empty(config('mail.from.address')) || config('mail.from.address') === 'hello@example.com') $problems[] = 'MAIL_FROM_ADDRESS n’est pas renseignée (adresse expéditrice validée dans Brevo).';

        return response()->json([
            'mailer' => $mailer,
            'host' => $smtp['host'] ?? null,
            'port' => $smtp['port'] ?? null,
            'username_set' => ! empty($smtp['username']),
            'password_set' => ! empty($smtp['password']),
            'from' => config('mail.from.address'),
            'admin_notify' => config('services.solima.admin_email'),
            'queue' => config('queue.default'),
            'pending_jobs' => DB::table('jobs')->count(),
            'failed_jobs' => DB::table('failed_jobs')->count(),
            'last_error' => $failed ? Str::limit(strtok($failed->exception, "\n"), 300) : null,
            'last_error_at' => $failed?->failed_at,
            'problems' => $problems,
        ]);
    }

    /** Envoie tout de suite (sans file d'attente) un e-mail de test à l'administrateur connecté. */
    public function test(Request $request): JsonResponse
    {
        $to = $request->user()->email;
        // 5 tests par heure et par compte : évite d’épuiser le quota gratuit Brevo (300 e-mails par jour).
        if (! RateLimiter::attempt('mail-test:'.$request->user()->id, 5, fn () => true, 3600)) {
            return response()->json(['ok' => false, 'message' => 'Trop de tests d’envoi : réessayez dans une heure.'], 429);
        }
        try {
            Mail::raw("Bonjour,\n\nCeci est un e-mail de test envoyé depuis le tableau de bord SOLIMA. Si vous le recevez, l’envoi des e-mails fonctionne.\n\nL’équipe SOLIMA", function ($m) use ($to) {
                $m->to($to)->subject('SOLIMA — test d’envoi des e-mails');
            });
        } catch (Throwable $e) {
            return response()->json(['ok' => false, 'message' => 'L’envoi a échoué : '.Str::limit($e->getMessage(), 300)], 502);
        }

        if (config('mail.default') !== 'smtp') {
            return response()->json(['ok' => false, 'message' => 'Aucun e-mail n’est parti : MAIL_MAILER n’est pas « smtp », le message a seulement été écrit dans le journal du serveur.']);
        }
        return response()->json(['ok' => true, 'message' => "E-mail de test envoyé à {$to} par Brevo. Vérifiez la boîte de réception et les courriers indésirables (spams)."]);
    }
}
