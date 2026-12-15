<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Alertes de péremption / seuils critiques : chaque matin (nécessite `php artisan schedule:run` chaque minute via cron).
Schedule::command('stock:alerts')->dailyAt('07:00')->withoutOverlapping();

// Exemples des e-mails SOLIMA, générés en HTML (aucun envoi) : storage/app/mail-previews/*.html
Artisan::command('solima:mail-preview', function () {
    $sub = new App\Models\NewsletterSubscriber(['email' => 'abonne@example.org', 'token' => str_repeat('x', 48)]);
    $post = new App\Models\NewsPost(['title' => 'Mission réussie à Parakou', 'category' => 'Terrain', 'location' => 'Parakou, Bénin', 'excerpt' => 'Consultations, dépistages et rééducation pour plus de 500 bénéficiaires.']);
    $app = new App\Models\VolunteerApplication(['full_name' => 'Association Exemple', 'email' => 'partenaire@example.org', 'country' => 'Bénin', 'motivation' => "Association Exemple\nNous souhaitons fournir du matériel de rééducation."]);
    $mails = [
        'newsletter-confirmation' => App\Mail\SolimaMails::newsletterConfirm($sub),
        'newsletter-actualite' => App\Mail\SolimaMails::newsPublished($post, $sub),
        'partenaire-reception' => App\Mail\SolimaMails::partnerReceived($app),
        'admin-nouvelle-demande' => App\Mail\SolimaMails::partnerAdminAlert($app),
        'partenaire-validation' => App\Mail\SolimaMails::partnerAccepted($app),
        'partenaire-refus' => App\Mail\SolimaMails::partnerRejected($app),
    ];
    $dir = storage_path('app/mail-previews');
    File::ensureDirectoryExists($dir);
    foreach ($mails as $name => $mail) {
        File::put("$dir/$name.html", $mail->render());
        $this->line("$dir/$name.html");
    }
})->purpose('Génère les exemples HTML des e-mails SOLIMA sans rien envoyer');

// Test réel de la connexion Brevo : envoie UN e-mail à l'adresse donnée avec le mailer configuré.
Artisan::command('solima:mail-test {email}', function (string $email) {
    $mailer = config('mail.default');
    if (in_array($mailer, ['log', 'array'], true)) {
        $this->warn("MAIL_MAILER=$mailer : rien ne sera réellement envoyé (e-mail écrit dans storage/logs).");
    } elseif (! $this->confirm("Envoyer un vrai e-mail via « $mailer » depuis ".config('mail.from.address')." vers $email ?")) {
        return 1;
    }
    Mail::to($email)->send(new App\Mail\SolimaMail(
        subjectLine: 'SOLIMA — Test de configuration des e-mails',
        heading: 'La configuration fonctionne',
        lines: ['Cet e-mail confirme que SOLIMA peut envoyer des messages via '.$mailer.'.', 'Envoyé le '.now()->format('d/m/Y à H:i').'.'],
        category: 'test',
    ));
    $this->info("E-mail remis à « $mailer ». Vérifiez la boîte de réception (et les indésirables) de $email.");
})->purpose('Envoie un e-mail de test pour vérifier la connexion Brevo');
