<?php

namespace App\Providers;

use App\Support\DatabaseMediaAdapter;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use League\Flysystem\Filesystem;
use Illuminate\Support\ServiceProvider;
use RuntimeException;
use Symfony\Component\Mailer\Bridge\Brevo\Transport\BrevoTransportFactory;
use Symfony\Component\Mailer\Transport\Dsn;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Disque « database » : photos gardées dans la base (MEDIA_DISK=database sur Render).
        Storage::extend('database', function ($app, array $config) {
            $adapter = new DatabaseMediaAdapter;

            return new FilesystemAdapter(new Filesystem($adapter, $config), $adapter, $config);
        });

        // Transport Brevo (API HTTP v3). La clé reste côté serveur, jamais dans le frontend.
        Mail::extend('brevo', function () {
            $key = config('services.brevo.key');
            if (! $key) {
                throw new RuntimeException('MAIL_MAILER=brevo mais BREVO_API_KEY est vide : aucun e-mail envoyé.');
            }

            return (new BrevoTransportFactory)->create(new Dsn('brevo+api', 'default', $key));
        });

        // Hors production : tous les e-mails partent vers une seule adresse de test (jamais vers de vrais abonnés).
        if (! $this->app->isProduction() && ($test = config('services.solima.mail_test_recipient'))) {
            Mail::alwaysTo($test);
        }
    }
}
