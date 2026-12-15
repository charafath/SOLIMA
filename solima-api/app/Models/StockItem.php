<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StockItem extends Model
{
    protected $guarded = ['id'];

    public function lots(): HasMany
    {
        return $this->hasMany(StockLot::class);
    }

    public function totalQuantity(): int
    {
        return (int) $this->lots()->sum('quantity');
    }
}
