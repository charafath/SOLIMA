<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Beneficiary extends Model
{
    protected $guarded = ['id'];

    // Chiffrement au repos des données cliniques (Crypt via casts)
    protected $casts = [
        'diagnosis' => 'encrypted',
        'care_acts' => 'encrypted',
        'medical_referral' => 'encrypted',
        'recorded_at' => 'datetime',
    ];

    public function identity(): HasOne
    {
        return $this->hasOne(BeneficiaryIdentity::class);
    }
}
