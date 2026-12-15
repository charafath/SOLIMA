<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureActiveAccount
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user() || ! $request->user()->is_active) {
            $request->user()?->currentAccessToken()?->delete();
            return response()->json(['message' => 'Ce compte est en attente de validation ou a été désactivé.'], 403);
        }

        return $next($request);
    }
}
