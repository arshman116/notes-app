<?php

// PHPUnit's XML <env> values are not always applied before Laravel resolves the
// application environment (especially when the container already has values
// set by Docker Compose). Force the isolated testing environment explicitly so
// RefreshDatabase can never touch the development database.
$testingEnv = [
    'APP_ENV' => 'testing',
    'APP_KEY' => 'base64:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
    'APP_DEBUG' => 'false',
    'BCRYPT_ROUNDS' => '4',
    'CACHE_STORE' => 'array',
    'MAIL_MAILER' => 'array',
    'QUEUE_CONNECTION' => 'sync',
    'SESSION_DRIVER' => 'array',
    'DB_CONNECTION' => 'pgsql',
    'DB_HOST' => 'db',
    'DB_PORT' => '5432',
    'DB_DATABASE' => 'notes_test',
    'DB_USERNAME' => 'notes',
    'DB_PASSWORD' => 'notes-local-only',
];

foreach ($testingEnv as $key => $value) {
    putenv("{$key}={$value}");
    $_ENV[$key] = $value;
    $_SERVER[$key] = $value;
}

require __DIR__.'/../vendor/autoload.php';
