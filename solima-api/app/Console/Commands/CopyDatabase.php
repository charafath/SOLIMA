<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Database\Connection;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Passage vers une nouvelle base (Neon) : copie toutes les données de l'ancienne base (OLD_DB_URL, en lecture seule)
 * vers la base du site, une seule fois, dans une transaction vérifiée. L'ancienne base n'est jamais modifiée.
 */
class CopyDatabase extends Command
{
    protected $signature = 'solima:copy-database {--from=solima_old : connexion source}';

    protected $description = 'Copie les données de l’ancienne base vers la nouvelle (une seule fois, vérifiée).';

    public function handle(): int
    {
        $from = (string) $this->option('from');
        $target = DB::connection();

        // Déjà copiée (ou base déjà en service) : on ne touche à rien.
        if ($target->table('users')->exists()) {
            $this->info('Base cible déjà remplie : aucune copie.');

            return self::SUCCESS;
        }
        $config = config("database.connections.$from");
        if (! $config || (($config['driver'] ?? '') !== 'sqlite' && empty($config['url']))) {
            $this->info('Aucune ancienne base indiquée (OLD_DB_URL) : aucune copie.');

            return self::SUCCESS;
        }

        $source = DB::connection($from);
        $tables = $this->orderedTables($source, $target);
        $this->info('Copie de '.count($tables).' tables…');

        $target->transaction(function () use ($source, $target, $tables) {
            // Lignes créées par les migrations (ex. opérateurs Mobile Money) : remplacées par celles de l'ancienne base.
            foreach (array_reverse($tables) as $table) {
                $target->table($table)->delete();
            }
            foreach ($tables as $table) {
                $this->copyTable($source, $target, $table);
            }
            foreach ($tables as $table) {
                $expected = $source->table($table)->count();
                $copied = $target->table($table)->count();
                if ($expected !== $copied) {
                    throw new RuntimeException("Table $table : $copied lignes copiées sur $expected. Copie annulée.");
                }
                $this->line("  $table : $copied");
            }
            if ($target->getDriverName() === 'pgsql') {
                $this->resetSequences($target, $tables);
            }
        });

        $this->info('Copie terminée et vérifiée.');

        return self::SUCCESS;
    }

    /** Tables à copier, parents avant enfants (clés étrangères). */
    private function orderedTables(Connection $source, Connection $target): array
    {
        $names = fn (Connection $c) => array_column($c->getSchemaBuilder()->getTables(), 'name');
        $tables = array_values(array_diff($names($source), ['migrations']));
        $missing = array_diff($tables, $names($target));
        if ($missing) {
            throw new RuntimeException('Tables absentes de la nouvelle base : '.implode(', ', $missing).'. Copie annulée.');
        }

        $deps = [];
        foreach ($tables as $table) {
            $deps[$table] = array_values(array_intersect(
                array_diff(array_column($source->getSchemaBuilder()->getForeignKeys($table), 'foreign_table'), [$table]),
                $tables,
            ));
        }
        $ordered = [];
        while ($deps) {
            $ready = array_keys(array_filter($deps, fn ($d) => ! array_diff($d, $ordered)));
            if (! $ready) {
                throw new RuntimeException('Dépendances circulaires entre tables : '.implode(', ', array_keys($deps)));
            }
            foreach ($ready as $table) {
                $ordered[] = $table;
                unset($deps[$table]);
            }
        }

        return $ordered;
    }

    private function copyTable(Connection $source, Connection $target, string $table): void
    {
        $columns = $source->getSchemaBuilder()->getColumnListing($table);
        // Petits paquets pour les photos (media_files), plus gros pour le reste.
        $batch = $table === 'media_files' ? 10 : 200;
        $rows = in_array('id', $columns, true)
            ? $source->table($table)->lazyById($batch)
            : $source->table($table)->orderBy($columns[0])->lazy($batch);

        $buffer = [];
        foreach ($rows as $row) {
            $buffer[] = (array) $row;
            if (count($buffer) >= $batch) {
                $target->table($table)->insert($buffer);
                $buffer = [];
            }
        }
        if ($buffer) {
            $target->table($table)->insert($buffer);
        }
    }

    /** Les compteurs d'identifiants repartent après le plus grand id copié. */
    private function resetSequences(Connection $target, array $tables): void
    {
        foreach ($tables as $table) {
            if (! in_array('id', $target->getSchemaBuilder()->getColumnListing($table), true)) {
                continue;
            }
            $sequence = $target->selectOne('select pg_get_serial_sequence(?, ?) as s', ['"'.$table.'"', 'id'])->s ?? null;
            if ($sequence) {
                $target->statement("select setval(?, coalesce((select max(id) from \"$table\"), 1), (select max(id) from \"$table\") is not null)", [$sequence]);
            }
        }
    }
}
