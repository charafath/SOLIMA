<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Mission extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'starts_on' => 'date',
        'ends_on' => 'date',
        'is_public' => 'boolean',
    ];

    public function volunteers(): BelongsToMany
    {
        return $this->belongsToMany(VolunteerApplication::class, 'mission_volunteers')
            ->withPivot(['role', 'visa_status', 'mission_order_issued'])
            ->withTimestamps();
    }

    public function beneficiaries(): HasMany
    {
        return $this->hasMany(Beneficiary::class);
    }
}
