<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Rôles Spatie, compte coordination, compteurs, missions, actualités et documents publics.
        $this->call(RolesAndCountersSeeder::class);
    }
}
