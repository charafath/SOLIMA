<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureActiveAccount
{
    /** Seules routes permises tant que le mot de passe temporaire n'a pas été remplacé. */
    private const ALLOWED_BEFORE_PASSWORD_CHANGE = ['api/auth/me', 'api/auth/logout', 'api/auth/password'];

    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user() || ! $request->user()->is_active) {
            $request->user()?->currentAccessToken()?->delete();
            return response()->json(['message' => 'Ce compte est en attente de validation ou a été désactivé.'], 403);
        }

        // 423 (verrouillé) : le frontend redirige vers la page de changement de mot de passe.
        if ($request->user()->must_change_password && ! $request->is(...self::ALLOWED_BEFORE_PASSWORD_CHANGE)) {
            return response()->json(['message' => 'Vous devez définir un nouveau mot de passe avant d’accéder à votre espace.'], 423);
        }

        return $next($request);
    }
}
