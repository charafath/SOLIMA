<?php

namespace App\Providers;

use Illuminate\Support\Facades\Mail;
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
