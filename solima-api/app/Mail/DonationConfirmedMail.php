<?php

namespace App\Mail;

use App\Models\Donation;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class DonationConfirmedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public Donation $donation) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'SOLIMA — Merci pour votre don !'
        );
    }

    public function content(): Content
    {
        $name = $this->donation->donor_name ?: 'Cher(e) donateur(trice)';
        $amount = number_format($this->donation->amount, 0, ',', ' ') . ' ' . $this->donation->currency;
        return new Content(
            htmlString: "<div style='font-family:sans-serif;color:#111827;max-width:560px;margin:auto;padding:24px;'>"
                . "<h2 style='color:#DC2626;'>Merci pour votre générosité, {$name} !</h2>"
                . "<p>Votre contribution de <strong>{$amount}</strong> (réf. <code>{$this->donation->reference}</code>) a bien été validée.</p>"
                . "<p>Elle finance directement les consultations, les séances de rééducation et le matériel médical de nos missions au Bénin.</p>"
                . "<p style='color:#059669;font-weight:bold;'>L'équipe SOLIMA</p>"
                . "</div>"
        );
    }
}
