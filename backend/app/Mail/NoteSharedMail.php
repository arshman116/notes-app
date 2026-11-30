<?php

namespace App\Mail;

use Carbon\CarbonImmutable;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

final class NoteSharedMail extends Mailable
{
    use Queueable;

    public function __construct(
        public readonly string $title,
        public readonly string $recipient,
        public readonly string $url,
        public readonly CarbonImmutable $expiresAt,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'A note has been shared with you');
    }

    public function content(): Content
    {
        return new Content(view: 'emails.note-shared');
    }
}
