<?php

return [
    'paths' => ['api/*'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_values(array_filter([
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        // FRONTEND_URL peut lister plusieurs adresses séparées par des virgules (Vercel + domaine SOLIMA).
        ...array_map(fn (string $o) => rtrim(trim($o), '/'), explode(',', (string) env('FRONTEND_URL', ''))),
    ])),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => ['Content-Disposition'],
    'max_age' => 0,
    'supports_credentials' => false,
];