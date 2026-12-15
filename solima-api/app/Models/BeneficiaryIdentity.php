<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BeneficiaryIdentity extends Model
{
    protected $guarded = ['id'];

    protected $casts = [
        'full_name' => 'encrypted',
        'phone' => 'encrypted',
    ];
}
