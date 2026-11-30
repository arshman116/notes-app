<?php

/**
 * Generates APP_KEY in the root .env file when it is empty. This runs inside
 * the backend container so local setup needs no host-side PHP or sed.
 */

$path = $argv[1] ?? '/workspace/.env';

if (! is_file($path)) {
    fwrite(STDERR, "Environment file not found: {$path}\n");
    exit(1);
}

$contents = file_get_contents($path);
if ($contents === false) {
    fwrite(STDERR, "Unable to read environment file: {$path}\n");
    exit(1);
}

if (preg_match('/^APP_KEY=(.+)$/m', $contents, $matches) === 1 && trim($matches[1]) !== '') {
    echo "APP_KEY already set.\n";
    exit(0);
}

$key = 'base64:'.base64_encode(random_bytes(32));

if (preg_match('/^APP_KEY=.*$/m', $contents) === 1) {
    $contents = preg_replace('/^APP_KEY=.*$/m', 'APP_KEY='.$key, $contents, 1);
} else {
    $contents = rtrim($contents, "\r\n")."\nAPP_KEY=".$key."\n";
}

if (file_put_contents($path, $contents) === false) {
    fwrite(STDERR, "Unable to write environment file: {$path}\n");
    exit(1);
}

echo "APP_KEY generated.\n";
