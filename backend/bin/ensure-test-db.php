<?php

/**
 * Creates the isolated PostgreSQL database used by phpunit. Safe to run
 * repeatedly and only ever connects to the local database service.
 */

$host = getenv('DB_HOST') ?: 'db';
$port = getenv('DB_PORT') ?: '5432';
$user = getenv('DB_USERNAME') ?: 'notes';
$password = getenv('DB_PASSWORD') ?: 'notes-local-only';
$testDatabase = getenv('DB_TEST_DATABASE') ?: 'notes_test';

if (preg_match('/^[A-Za-z0-9_]+$/', $testDatabase) !== 1) {
    fwrite(STDERR, "Invalid DB_TEST_DATABASE name.\n");
    exit(1);
}

try {
    $pdo = new PDO(
        "pgsql:host={$host};port={$port};dbname=postgres",
        $user,
        $password,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION],
    );

    $statement = $pdo->prepare('SELECT 1 FROM pg_database WHERE datname = :name');
    $statement->execute(['name' => $testDatabase]);

    if ($statement->fetchColumn() === false) {
        $pdo->exec('CREATE DATABASE "'.$testDatabase.'"');
        echo "Created test database {$testDatabase}.\n";
    } else {
        echo "Test database {$testDatabase} already exists.\n";
    }
} catch (PDOException $exception) {
    fwrite(STDERR, "Unable to prepare test database: {$exception->getMessage()}\n");
    exit(1);
}
