<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\DonationConfirmedMail;
use App\Models\Donation;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Mail;

class PaymentWebhookController extends Controller
{
    public function handle(Request $request, string $provider): Response
    {
        abort_unless(in_array($provider, ['fedapay', 'kkiapay'], true), 404);

        $secret = config("services.{$provider}.webhook_secret");
        $signature = (string) $request->header('X-Signature', '');
        $expected = hash_hmac('sha256', $request->getContent(), (string) $secret);

        abort_unless($secret && hash_equals($expected, $signature), 401, 'Signature invalide');

        $reference = $request->input('reference');
        $status = $request->input('status');

        $donation = Donation::where('reference', $reference)->first();
        if (! $donation) {
            return response('ok', 200);
        }

        if ($status === 'approved' && $donation->status !== 'approved') {
            $donation->update([
                'status' => 'approved',
                'paid_at' => now(),
                'provider_transaction_id' => $request->input('transaction_id'),
            ]);
            if ($donation->donor_email) {
                Mail::to($donation->donor_email)->queue(new DonationConfirmedMail($donation));
            }
        } elseif (in_array($status, ['declined', 'canceled'], true) && $donation->status === 'pending') {
            $donation->update(['status' => $status]);
        }

        return response('ok', 200);
    }
}
