<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;

class AdminUserController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:users,email'],
            // Un administrateur peut nommer d'autres administrateurs ; le rôle technique Super-Admin reste hors de l'interface.
            'role' => ['required', 'in:administrateur,directeur_general,tresoriere,secretaire,partenaire'],
        ]);

        $temporaryPassword = Str::password(24);
        $user = DB::transaction(function () use ($data, $temporaryPassword) {
            $user = User::create([
                'name' => $data['name'],
                'email' => strtolower($data['email']),
                'password' => $temporaryPassword,
                'is_active' => true,
                'email_verified_at' => now(),
                'must_change_password' => true,
            ]);
            $user->assignRole(Role::findOrCreate($data['role'], 'web'));
            return $user;
        });

        return response()->json([
            'message' => 'Compte créé. Le mot de passe temporaire ne sera affiché qu’une seule fois.',
            'user' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email, 'role' => $data['role']],
            'temporary_password' => $temporaryPassword,
        ], 201);
    }
}
