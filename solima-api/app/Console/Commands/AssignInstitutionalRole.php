<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Spatie\Permission\Models\Role;

class AssignInstitutionalRole extends Command
{
    protected $signature = 'solima:assign-role {email} {role : administrateur|directeur_general|tresoriere|secretaire|partenaire}';
    protected $description = 'Attribue un rôle institutionnel à un compte SOLIMA existant.';

    public function handle(): int
    {
        $allowed = ['administrateur', 'directeur_general', 'tresoriere', 'secretaire', 'partenaire'];
        $roleName = (string) $this->argument('role');
        if (! in_array($roleName, $allowed, true)) {
            $this->components->error('Rôle non autorisé. Valeurs acceptées : ' . implode(', ', $allowed));
            return self::INVALID;
        }

        $user = User::where('email', (string) $this->argument('email'))->first();
        if (! $user) {
            $this->components->error('Aucun compte existant ne correspond à cette adresse.');
            return self::FAILURE;
        }

        $user->syncRoles([Role::findOrCreate($roleName, 'web')]);
        $this->components->info("Rôle {$roleName} attribué à {$user->email}.");
        return self::SUCCESS;
    }
}
