<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class StockAlertAdminMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public array $expiringLines, public array $lowLines) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'SOLIMA [Alerte Stock] — Péremptions proches & seuils critiques'
        );
    }

    public function content(): Content
    {
        $expHtml = count($this->expiringLines)
            ? '<ul><li>' . implode('</li><li>', array_map('e', $this->expiringLines)) . '</li></ul>'
            : '<p>Aucun lot proche de la péremption.</p>';
        $lowHtml = count($this->lowLines)
            ? '<ul><li>' . implode('</li><li>', array_map('e', $this->lowLines)) . '</li></ul>'
            : '<p>Aucun article sous le seuil critique.</p>';

        return new Content(
            htmlString: "<div style='font-family:sans-serif;color:#111827;max-width:600px;margin:auto;padding:24px;'>"
                . "<h2 style='color:#DC2626;'>Alerte inventaire pharmaceutique SOLIMA</h2>"
                . "<h3>Lots proches de la péremption</h3>{$expHtml}"
                . "<h3>Articles sous le seuil critique</h3>{$lowHtml}"
                . "</div>"
        );
    }
}
