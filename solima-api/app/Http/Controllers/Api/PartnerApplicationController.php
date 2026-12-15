<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\VolunteerApplication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use App\Mail\SolimaMails;
use Illuminate\Support\Facades\Mail;
use Spatie\Permission\Models\Role;

class PartnerApplicationController extends Controller
{
    /**
     * Enregistrer une demande d'adhésion partenaire.
     */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:30'],
            'organization' => ['nullable', 'string', 'max:160'],
            'country' => ['required', 'string', 'max:60'],
            'motivation' => ['required', 'string', 'max:3000'],
            'password' => ['required', 'string', 'min:12', 'confirmed'],
            'consent_given' => ['accepted'],
        ]);

        $data['email'] = strtolower(trim($data['email']));

        if (User::where('email', $data['email'])->exists()) {
            throw ValidationException::withMessages([
                'email' => [
                    'Un compte existe déjà avec cette adresse e-mail.',
                ],
            ]);
        }

        $application = DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'is_active' => false,
            ]);

            $partnerRole = Role::findOrCreate('partenaire', 'web');
            $user->assignRole($partnerRole);

            return VolunteerApplication::create([
                'user_id' => $user->id,
                'type' => 'partner',
                'full_name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'profession' => 'Partenaire',
                'country' => $data['country'],
                'motivation' => trim(
                    ($data['organization'] ?? '') . "\n" .
                    $data['motivation']
                ),
                'consent_given' => true,
                'consent_at' => now(),
                'status' => 'received',
            ]);
        });

        Mail::to($application->email)->queue(SolimaMails::partnerReceived($application));
        foreach (SolimaMails::adminRecipients() as $admin) {
            Mail::to($admin)->queue(SolimaMails::partnerAdminAlert($application));
        }

        return response()->json([
            'id' => $application->id,
            'status' => 'received',
            'message' => 'Votre demande a été enregistrée. Votre accès sera activé après validation.',
        ], 201);
    }

    /**
     * Afficher les demandes des partenaires.
     */
    public function index(): JsonResponse
    {
        $applications = VolunteerApplication::query()
            ->where('type', 'partner')
            ->with('user:id,name,email,is_active')
            ->latest()
            ->paginate(25);

        return response()->json($applications);
    }
}

