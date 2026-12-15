<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Beneficiary;
use App\Models\Donation;
use App\Models\Mission;
use App\Models\StockItem;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    /** Rôles autorisés par type d'export : les données médicales et financières ne sont pas ouvertes à tous. */
    private const CSV_ROLES = [
        'beneficiaries' => ['Super-Admin', 'Coordinateur Mission', 'Personnel Médical'],
        'stocks' => ['Super-Admin', 'Coordinateur Mission', 'Logisticien', 'administrateur'],
        'donations' => ['Super-Admin', 'Coordinateur Mission', 'administrateur', 'tresoriere'],
    ];

    public function exportCsv(Request $request, string $type): StreamedResponse
    {
        abort_unless(array_key_exists($type, self::CSV_ROLES), 404);
        abort_unless($request->user()->hasAnyRole(self::CSV_ROLES[$type]), 403, 'Accès refusé à cet export.');

        $filename = "solima-{$type}-" . now()->format('Y-m-d') . '.csv';

        return response()->streamDownload(function () use ($type) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");

            if ($type === 'beneficiaries') {
                $this->csvRow($out, ['Code Patient', 'Âge', 'Sexe', 'Structure', 'Diagnostic', 'Actes', 'Orientation', 'Date'], ';');
                Beneficiary::orderByDesc('recorded_at')->chunk(200, function ($rows) use ($out) {
                    foreach ($rows as $b) {
                        $this->csvRow($out, [
                            $b->patient_code,
                            $b->age,
                            $b->sex,
                            $b->host_structure,
                            $b->diagnosis,
                            $b->care_acts,
                            $b->medical_referral,
                            $b->recorded_at?->format('Y-m-d H:i'),
                        ], ';');
                    }
                });
            } elseif ($type === 'stocks') {
                $this->csvRow($out, ['Article', 'Catégorie', 'Unité', 'Lot', 'Péremption', 'Quantité', 'Seuil alerte'], ';');
                foreach (StockItem::with('lots')->orderBy('name')->get() as $item) {
                    foreach ($item->lots as $lot) {
                        $this->csvRow($out, [
                            $item->name,
                            $item->category,
                            $item->unit,
                            $lot->lot_number,
                            $lot->expires_on?->format('Y-m-d'),
                            $lot->quantity,
                            $item->alert_threshold,
                        ], ';');
                    }
                }
            } else {
                $this->csvRow($out, ['Référence', 'Prestataire', 'Opérateur', 'Montant', 'Devise', 'Statut', 'Donateur', 'Date'], ';');
                Donation::latest()->chunk(200, function ($rows) use ($out) {
                    foreach ($rows as $d) {
                        $this->csvRow($out, [
                            $d->reference,
                            $d->provider,
                            $d->operator,
                            $d->amount,
                            $d->currency,
                            $d->status,
                            $d->donor_name,
                            $d->paid_at?->format('Y-m-d H:i') ?? $d->created_at?->format('Y-m-d H:i'),
                        ], ';');
                    }
                });
            }

            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Écrit une ligne CSV en neutralisant les formules Excel (=, +, -, @) saisies par des tiers. */
    private function csvRow($out, array $row, string $separator = ';'): void
    {
        $safe = array_map(
            fn ($v) => is_string($v) && $v !== '' && str_contains("=+-@\t\r", $v[0]) ? "'".$v : $v,
            $row
        );
        fputcsv($out, $safe, $separator);
    }

    public function exportPdfSummary(): Response
    {
        $patientsCount = Beneficiary::count();
        $missionsCount = Mission::count();
        $donationsSum = Donation::where('status', 'approved')->sum('amount');
        $stockCount = StockItem::count();

        $html = "<html><head><meta charset='utf-8'><style>"
            . "body{font-family:DejaVu Sans,sans-serif;color:#111827;padding:24px;}"
            . "h1{color:#DC2626;border-bottom:2px solid #DC2626;padding-bottom:8px;}"
            . "table{width:100%;border-collapse:collapse;margin-top:16px;}"
            . "td,th{border:1px solid #D1D5DB;padding:10px;text-align:left;}"
            . "th{background:#F9FAFB;}"
            . "</style></head><body>"
            . "<h1>SOLIMA — Bilan d'activité &amp; Impact</h1>"
            . "<p>Solidarité Médicale pour l'Afrique — Édité le " . now()->format('d/m/Y') . "</p>"
            . "<table><tr><th>Indicateur</th><th>Valeur</th></tr>"
            . "<tr><td>Dossiers patients enregistrés</td><td><strong>{$patientsCount}</strong></td></tr>"
            . "<tr><td>Missions répertoriées</td><td><strong>{$missionsCount}</strong></td></tr>"
            . "<tr><td>Références pharmaceutiques en stock</td><td><strong>{$stockCount}</strong></td></tr>"
            . "<tr><td>Dons validés</td><td><strong>" . number_format($donationsSum, 0, ',', ' ') . " XOF</strong></td></tr>"
            . "</table></body></html>";

        if (class_exists(\Barryvdh\DomPDF\Facade\Pdf::class)) {
            return \Barryvdh\DomPDF\Facade\Pdf::loadHTML($html)->download('solima-bilan-' . now()->format('Y-m-d') . '.pdf');
        }

        $lines = [
            "SOLIMA - Bilan d'activite & Impact (" . now()->format('d/m/Y') . ")",
            "Dossiers patients enregistres : {$patientsCount}",
            "Missions repertoriees : {$missionsCount}",
            "References en stock : {$stockCount}",
            "Dons valides : {$donationsSum} XOF",
        ];
        $pdf = $this->buildSimplePdf($lines);

        return response($pdf, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="solima-bilan-' . now()->format('Y-m-d') . '.pdf"',
        ]);
    }

    private function buildSimplePdf(array $lines): string
    {
        $stream = "BT
/F1 13 Tf
50 760 Td
";
        foreach ($lines as $i => $line) {
            $safe = str_replace(['\\', '(', ')'], ['\\', '\(', '\)'], $line);
            if ($i > 0) {
                $stream .= "0 -24 Td
";
            }
            $stream .= "({$safe}) Tj
";
        }
        $stream .= "ET";

        $objects = [
            "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
            "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
            "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj",
            "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
            "5 0 obj << /Length " . strlen($stream) . " >> stream
{$stream}
endstream endobj",
        ];

        $pdf = "%PDF-1.4
";
        $offsets = [0];
        foreach ($objects as $obj) {
            $offsets[] = strlen($pdf);
            $pdf .= $obj . "
";
        }
        $xref = strlen($pdf);
        $pdf .= "xref
0 " . (count($objects) + 1) . "
0000000000 65535 f 
";
        for ($i = 1; $i <= count($objects); $i++) {
            $pdf .= sprintf("%010d 00000 n 
", $offsets[$i]);
        }
        $pdf .= "trailer << /Size " . (count($objects) + 1) . " /Root 1 0 R >>
startxref
{$xref}
%%EOF";

        return $pdf;
    }
}
