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
    private const ROLES = ['administrateur', 'directeur_general', 'tresoriere', 'secretaire', 'partenaire'];

    /** Comptes gérables depuis l’interface : tous sauf le compte technique Super-Admin. */
    public function index(): JsonResponse
    {
        $users = User::with('roles:id,name')->orderBy('name')->get()
            ->reject(fn (User $u) => $u->hasRole('Super-Admin'))
            ->map(fn (User $u) => [
                'id' => $u->id, 'name' => $u->name, 'email' => $u->email,
                'role' => $u->roles->first()?->name, 'is_active' => (bool) $u->is_active,
            ])->values();

        return response()->json(['data' => $users]);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        // On ne modifie ni soi-même (évite de perdre son propre accès) ni le compte technique Super-Admin.
        abort_if($user->is($request->user()), 403, "Vous ne pouvez pas modifier votre propre compte.");
        abort_if($user->hasRole('Super-Admin'), 403, "Ce compte ne peut pas être modifié depuis l’interface.");

        $data = $request->validate([
            'role' => ['sometimes', 'in:'.implode(',', self::ROLES)],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        DB::transaction(function () use ($user, $data) {
            if (isset($data['role'])) $user->syncRoles([Role::findOrCreate($data['role'], 'web')]);
            if (array_key_exists('is_active', $data)) $user->update(['is_active' => $data['is_active']]);
            // Déconnecte la personne : ses nouveaux droits s’appliquent dès sa prochaine connexion.
            $user->tokens()->delete();
        });

        return response()->json(['message' => "Compte mis à jour.", 'user' => [
            'id' => $user->id, 'name' => $user->name, 'email' => $user->email,
            'role' => $user->roles()->first()?->name, 'is_active' => (bool) $user->is_active,
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:users,email'],
            // Un administrateur peut nommer d'autres administrateurs ; le rôle technique Super-Admin reste hors de l'interface.
            'role' => ['required', 'in:'.implode(',', self::ROLES)],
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
