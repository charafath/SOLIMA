<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Beneficiary;
use App\Models\Donation;
use App\Models\Mission;
use App\Models\VolunteerApplication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $user = $request->user();
        $roles = $user->getRoleNames()->values();
        $isFinance = $user->hasAnyRole(['administrateur', 'Super-Admin', 'tresoriere', 'directeur_general']);
        $isAdmin = $user->hasAnyRole(['administrateur', 'Super-Admin', 'directeur_general']); // examen des candidatures

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'roles' => $roles,
            ],
            'stats' => [
                'missions_total' => Mission::count(),
                'missions_active' => Mission::where('status', 'ongoing')->count(),
                'beneficiaries_total' => Beneficiary::count(),
                'donations_paid' => $isFinance ? Donation::where('status', 'approved')->sum('amount') : null,
                'donations_pending' => $isFinance ? Donation::whereIn('status', ['pending', 'pledged'])->count() : null,
                'partner_applications_pending' => $isAdmin ? VolunteerApplication::where('type', 'partner')->where('status', 'received')->count() : null,
                'volunteer_applications_pending' => $isAdmin ? VolunteerApplication::where('type', 'volunteer')->where('status', 'received')->count() : null,
            ],
            'missions_by_status' => Mission::query()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status'),
            'recent_missions' => Mission::query()->latest()->limit(5)->get(['id', 'title', 'location', 'status', 'starts_on']),
            'recent_partner_applications' => $isAdmin
                ? VolunteerApplication::where('type', 'partner')->latest()->limit(5)->get(['id', 'full_name', 'email', 'country', 'status', 'created_at'])
                : [],
        ]);
    }
}
