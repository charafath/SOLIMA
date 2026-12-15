<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    // Paiements Mobile Money : secrets de signature des webhooks (voir PaymentWebhookController)
    'fedapay' => [
        'webhook_secret' => env('FEDAPAY_WEBHOOK_SECRET'),
    ],

    'kkiapay' => [
        'webhook_secret' => env('KKIAPAY_WEBHOOK_SECRET'),
    ],

    'brevo' => [
        'key' => env('BREVO_API_KEY'),
    ],

    // Adresses de SOLIMA : notifications internes et destinataire unique des e-mails hors production.
    'solima' => [
        'admin_email' => env('SOLIMA_ADMIN_NOTIFY_EMAIL'),
        // Premier administrateur créé au déploiement (seeder) ; mot de passe à changer à la 1re connexion.
        'initial_admin_email' => env('SOLIMA_ADMIN_EMAIL', 'admin@solima-afrique.org'),
        'initial_admin_password' => env('SOLIMA_ADMIN_PASSWORD'),
        'mail_test_recipient' => env('MAIL_TEST_RECIPIENT'),
        // Première adresse de FRONTEND_URL : celle des liens dans les e-mails.
        'frontend_url' => rtrim(trim(explode(',', (string) env('FRONTEND_URL', 'http://localhost:3000'))[0]), '/'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

];
