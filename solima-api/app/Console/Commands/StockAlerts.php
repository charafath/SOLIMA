<?php

namespace App\Console\Commands;

use App\Mail\StockAlertAdminMail;
use App\Models\StockItem;
use App\Models\StockLot;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

class StockAlerts extends Command
{
    protected $signature = 'stock:alerts {--days=60 : Alerte avant péremption (jours)}';
    protected $description = 'Liste et envoie par e-mail les alertes de péremption et seuils critiques';

    public function handle(): int
    {
        $days = (int) $this->option('days');

        $expiring = StockLot::with('item')
            ->where('quantity', '>', 0)
            ->whereNotNull('expires_on')
            ->whereDate('expires_on', '<=', now()->addDays($days))
            ->orderBy('expires_on')
            ->get();

        $low = StockItem::all()->filter(fn (StockItem $i) => $i->totalQuantity() <= $i->alert_threshold);

        $expiringLines = [];
        foreach ($expiring as $lot) {
            $msg = "Péremption {$lot->expires_on->format('d/m/Y')} : {$lot->item->name} (lot {$lot->lot_number}, {$lot->quantity})";
            $expiringLines[] = $msg;
            $this->warn($msg);
        }

        $lowLines = [];
        foreach ($low as $item) {
            $msg = "Seuil critique : {$item->name} ({$item->totalQuantity()} / seuil {$item->alert_threshold})";
            $lowLines[] = $msg;
            $this->error($msg);
        }

        if ((count($expiringLines) > 0 || count($lowLines) > 0) && ($adminEmail = config('mail.from.address'))) {
            Mail::to($adminEmail)->queue(new StockAlertAdminMail($expiringLines, $lowLines));
        }

        return self::SUCCESS;
    }
}
