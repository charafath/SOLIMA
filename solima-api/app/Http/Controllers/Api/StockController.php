<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\StockItem;
use App\Models\StockLot;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class StockController extends Controller
{
    public function index(): JsonResponse
    {
        $items = StockItem::with(['lots' => fn ($q) => $q->orderBy('expires_on')])
            ->orderBy('name')
            ->get()
            ->map(function (StockItem $item) {
                $total = $item->lots->sum('quantity');
                return [
                    'id' => $item->id,
                    'name' => $item->name,
                    'category' => $item->category,
                    'unit' => $item->unit,
                    'alert_threshold' => $item->alert_threshold,
                    'total_quantity' => $total,
                    'is_low' => $total <= $item->alert_threshold,
                    'lots' => $item->lots->map(fn (StockLot $lot) => [
                        'id' => $lot->id,
                        'lot_number' => $lot->lot_number,
                        'expires_on' => $lot->expires_on?->toDateString(),
                        'quantity' => $lot->quantity,
                        'expiring_soon' => $lot->expires_on && $lot->expires_on->lte(now()->addDays(60)),
                    ]),
                ];
            });

        return response()->json($items);
    }

    public function storeItem(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:140'],
            'category' => ['required', 'in:medicament,consommable,orthopedie'],
            'unit' => ['required', 'string', 'max:20'],
            'alert_threshold' => ['required', 'integer', 'min:0'],
            'lot_number' => ['nullable', 'string', 'max:60'],
            'expires_on' => ['nullable', 'date'],
            'initial_quantity' => ['nullable', 'integer', 'min:0'],
        ]);

        $item = DB::transaction(function () use ($data) {
            $item = StockItem::create([
                'name' => $data['name'],
                'category' => $data['category'],
                'unit' => $data['unit'],
                'alert_threshold' => $data['alert_threshold'],
            ]);

            if (! empty($data['lot_number'])) {
                $item->lots()->create([
                    'lot_number' => $data['lot_number'],
                    'expires_on' => $data['expires_on'] ?? null,
                    'quantity' => $data['initial_quantity'] ?? 0,
                ]);
            }

            return $item->load('lots');
        });

        return response()->json($item, 201);
    }

    public function recordMovement(Request $request): JsonResponse
    {
        $data = $request->validate([
            'client_uuid' => ['nullable', 'uuid'],
            'stock_lot_id' => ['required', 'integer', 'exists:stock_lots,id'],
            'mission_id' => ['nullable', 'integer', 'exists:missions,id'],
            'direction' => ['required', 'in:in,out'],
            'quantity' => ['required', 'integer', 'min:1'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $movement = DB::transaction(function () use ($data, $request) {
            $lot = StockLot::lockForUpdate()->findOrFail($data['stock_lot_id']);
            $delta = $data['direction'] === 'in' ? $data['quantity'] : -$data['quantity'];

            if ($lot->quantity + $delta < 0) {
                abort(422, 'Stock insuffisant sur ce lot.');
            }

            $lot->increment('quantity', $delta);

            return StockMovement::create([
                'client_uuid' => $data['client_uuid'] ?? (string) Str::uuid(),
                'stock_lot_id' => $lot->id,
                'mission_id' => $data['mission_id'] ?? null,
                'direction' => $data['direction'],
                'quantity' => $data['quantity'],
                'note' => $data['note'] ?? null,
                'recorded_by' => $request->user()->id,
                'recorded_at' => now(),
            ]);
        });

        return response()->json($movement, 201);
    }
}
