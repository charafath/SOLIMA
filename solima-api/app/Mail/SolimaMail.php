<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;
use Illuminate\Queue\SerializesModels;

/** E-mail SOLIMA générique (mise en page commune) ; les textes sont définis dans SolimaMails. */
class SolimaMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    /** @param list<string> $lines */
    public function __construct(
        public string $subjectLine,
        public string $heading,
        public array $lines,
        public ?string $actionLabel = null,
        public ?string $actionUrl = null,
        public ?string $footerNote = null,
        public ?string $unsubscribeUrl = null,
        public ?string $imageUrl = null,
        public ?string $oneClickUnsubscribeUrl = null,
        public string $category = 'transactionnel',
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->subjectLine, tags: ['solima', $this->category]);
    }

    public function headers(): Headers
    {
        // Désinscription en un clic (Gmail / Yahoo l'exigent pour les envois groupés).
        return new Headers(text: $this->oneClickUnsubscribeUrl ? [
            'List-Unsubscribe' => '<'.$this->oneClickUnsubscribeUrl.'>',
            'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click',
        ] : []);
    }

    public function content(): Content
    {
        return new Content(view: 'emails.solima', with: [
            'preheader' => $this->lines[0] ?? $this->heading,
        ]);
    }
}
