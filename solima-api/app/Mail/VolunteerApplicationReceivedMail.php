<?php

namespace App\Mail;

use App\Models\VolunteerApplication;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class VolunteerApplicationReceivedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public VolunteerApplication $application) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'SOLIMA — Confirmation de réception de votre candidature'
        );
    }

    public function content(): Content
    {
        return new Content(
            htmlString: "<div style='font-family:sans-serif;color:#111827;max-width:560px;margin:auto;padding:24px;'>"
                . "<h2 style='color:#DC2626;'>Merci {$this->application->full_name} !</h2>"
                . "<p>Nous avons bien reçu votre dossier ({$this->application->profession}) auprès de <strong>Solidarité Médicale pour l'Afrique (SOLIMA)</strong>.</p>"
                . "<p>Notre bureau examine votre profil et vos disponibilités, et reviendra vers vous très prochainement.</p>"
                . "<p style='font-size:12px;color:#6B7280;margin-top:24px;'>Conformément au RGPD, vous pouvez demander la suppression de votre dossier à tout moment.</p>"
                . "</div>"
        );
    }
}
