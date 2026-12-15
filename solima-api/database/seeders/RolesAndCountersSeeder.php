<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;

class RolesAndCountersSeeder extends Seeder
{
    public function run(): void
    {
        foreach (['Super-Admin', 'Coordinateur Mission', 'Personnel Médical', 'Logisticien', 'administrateur', 'directeur_general', 'tresoriere', 'secretaire', 'partenaire'] as $name) {
            Role::findOrCreate($name, 'web');
        }

        // Mot de passe admin : SOLIMA_ADMIN_PASSWORD en production ; valeur de démo uniquement en local/test.
        $password = config('services.solima.initial_admin_password'); // via config : env() est ignoré après config:cache
        if (! $password) {
            if (app()->environment('local', 'testing')) {
                $password = 'Solima2026!';
            } else {
                $password = Str::random(24);
                $this->command?->warn("SOLIMA_ADMIN_PASSWORD absent : mot de passe admin généré : {$password}");
            }
        }

        $admin = User::firstOrCreate(
            ['email' => strtolower((string) config('services.solima.initial_admin_email'))],
            ['name' => 'Coordination SOLIMA', 'password' => $password, 'is_active' => true, 'must_change_password' => ! app()->environment('local', 'testing')]   // haché par le cast 'hashed'
        );
        $admin->assignRole('Super-Admin');

        // Compteurs à zéro partout ; les valeurs réelles se saisissent depuis le tableau de bord.
        $counters = [
            ['key' => 'patients', 'label' => 'Patients soignés', 'position' => 1, 'value' => 0],
            ['key' => 'sessions', 'label' => 'Séances de rééducation', 'position' => 2, 'value' => 0],
            ['key' => 'missions', 'label' => 'Missions réalisées', 'position' => 3, 'value' => 0],
        ];
        foreach ($counters as $c) {
            // insertOrIgnore : ne jamais écraser un chiffre déjà saisi par l'administration.
            DB::table('impact_counters')->insertOrIgnore($c + ['created_at' => now(), 'updated_at' => now()]);
        }

        // Missions, actualités et documents ci-dessous = simulations : jamais en production.
        if (! app()->environment('local', 'testing')) {
            return;
        }

        DB::table('missions')->updateOrInsert(
            ['title' => 'Mission Soins Primaires & Kinésithérapie — Parakou'],
            [
                'location' => 'Parakou, Bénin',
                'host_structure' => 'Centre de Promotion Sociale des Aveugles de Parakou',
                'starts_on' => '2026-10-12',
                'ends_on' => '2026-10-26',
                'status' => 'done',
                'summary' => 'Consultations de médecine générale, dépistages ophtalmologiques et 240 séances de rééducation fonctionnelle.',
                'is_public' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );

        DB::table('missions')->updateOrInsert(
            ['title' => 'Mission Pluridisciplinaire & Appareillage — Borgou'],
            [
                'location' => 'Parakou & Tchaourou, Bénin',
                'host_structure' => 'Centre de Promotion Sociale des Aveugles & dispensaires partenaires',
                'starts_on' => '2027-02-15',
                'ends_on' => '2027-03-01',
                'status' => 'planned',
                'summary' => 'Déploiement d’une équipe de médecins, kinésithérapeutes et infirmiers avec dotation de matériel orthopédique.',
                'is_public' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );

        $news = [
            [
                'slug' => 'mission-parakou-centre-aveugles',
                'title' => 'Mission médicale et rééducation au Centre de Promotion Sociale des Aveugles de Parakou',
                'category' => 'Terrain',
                'location' => 'Parakou, Bénin',
                'excerpt' => 'Consultations de médecine générale, dépistages visuels et séances de kinésithérapie menés auprès des pensionnaires et riverains.',
                'is_published' => true,
                'published_at' => now()->subDays(6),
            ],
            [
                'slug' => 'dotation-materiel-orthopedique-benin',
                'title' => 'Acheminement d’un lot de matériel de rééducation et de consommables médicaux',
                'category' => 'Logistique',
                'location' => 'Cotonou & Parakou',
                'excerpt' => 'Béquilles, attelles et trousses de soins primaires intégrés à notre inventaire terrain pour les prochaines interventions.',
                'is_published' => true,
                'published_at' => now()->subDays(18),
            ],
            [
                'slug' => 'appel-benevoles-sante-2027',
                'title' => 'Ouverture des candidatures bénévoles pour les prochaines missions au Bénin',
                'category' => 'Recrutement',
                'location' => 'France & Bénin',
                'excerpt' => 'Médecins généralistes, kinésithérapeutes et infirmiers peuvent désormais déposer leur dossier en ligne.',
                'is_published' => true,
                'published_at' => now()->subDays(29),
            ],
        ];
        foreach ($news as $item) {
            DB::table('news_posts')->updateOrInsert(
                ['slug' => $item['slug']],
                $item + ['created_at' => now(), 'updated_at' => now()]
            );
        }

        $docs = [
            ['title' => 'Statuts officiels de l’association SOLIMA (Mai 2025)', 'category' => 'statuts', 'year' => 2025, 'file_path' => '/docs/statuts-solima-2025.pdf'],
            ['title' => 'Rapport moral et bilan de terrain — Parakou 2026', 'category' => 'rapport_moral', 'year' => 2026, 'file_path' => '/docs/rapport-moral-2026.pdf'],
            ['title' => 'Bilan financier annuel certifié 2026', 'category' => 'bilan_financier', 'year' => 2026, 'file_path' => '/docs/bilan-financier-2026.pdf'],
        ];
        foreach ($docs as $d) {
            DB::table('public_documents')->updateOrInsert(
                ['title' => $d['title']],
                $d + ['created_at' => now(), 'updated_at' => now()]
            );
        }
    }
}
