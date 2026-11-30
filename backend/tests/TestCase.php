<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    private static int $clientIp = 1;

    protected function setUp(): void
    {
        parent::setUp();

        // Sanctum only activates its stateful (cookie + session) middleware when
        // the request declares a first-party frontend origin.
        $this->withHeader('Origin', 'http://localhost:8080');

        // Keep throttle buckets isolated between tests in the same process.
        $suffix = self::$clientIp++;
        $this->withServerVariables([
            'REMOTE_ADDR' => '10.0.'.intdiv($suffix, 256).'.'.($suffix % 256),
        ]);
    }
}
