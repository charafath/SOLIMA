<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\SolimaMails;
use App\Mail\VolunteerApplicationReceivedMail;
use App\Models\VolunteerApplication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class VolunteerApplicationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = VolunteerApplication::query()
            ->with('user:id,name,email,is_active')
            ->latest();

        if ($status = $request->query('status')) {
            $query->where('status', $status);
        }

        return response()->json($query->paginate(30));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'type' => ['required', 'in:volunteer,partner'],
            'full_name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160'],
            'phone' => ['nullable', 'string', 'max:30'],
            'profession' => ['required', 'string', 'max:60'],
            'country' => ['nullable', 'string', 'max:60'],
            'availabilities' => ['nullable', 'array'],
            'availabilities.*' => ['string', 'max:60'],
            'motivation' => ['nullable', 'string', 'max:3000'],
            'cv' => ['required', 'file', 'mimetypes:application/pdf', 'max:5120'],
            'diploma' => ['nullable', 'file', 'mimetypes:application/pdf', 'max:5120'],
            'consent_given' => ['accepted'],
        ]);

        $disk = config('filesystems.volunteer_disk', 's3');

        $application = VolunteerApplication::create([
            ...collect($data)->except(['cv', 'diploma'])->all(),
            'cv_path' => $request->file('cv')->store('volunteers/cv', $disk),
            'diploma_path' => $request->hasFile('diploma')
                ? $request->file('diploma')->store('volunteers/diplomas', $disk)
                : null,
            'consent_at' => now(),
        ]);

        Mail::to($application->email)->queue(
            new VolunteerApplicationReceivedMail($application)
        );

        return response()->json([
            'id' => $application->id,
            'status' => 'received',
        ], 201);
    }

    public function updateStatus(
        Request $request,
        VolunteerApplication $application
    ): JsonResponse {
        $data = $request->validate([
            'status' => ['required', 'in:received,reviewing,accepted,rejected'],
        ]);

        $previous = $application->status;

        DB::transaction(function () use ($data, $application) {
            $application->status = $data['status'];
            $application->save();

            // Activation ou désactivation du compte partenaire.
            if ($application->type === 'partner' && $application->user) {
                $application->user->is_active =
                    $data['status'] === 'accepted';

                $application->user->save();
            }
        });

        // Décision partenaire : un seul e-mail, uniquement quand le statut change vraiment.
        if ($application->type === 'partner' && $previous !== $data['status'] && in_array($data['status'], ['accepted', 'rejected'], true)) {
            Mail::to($application->email)->queue($data['status'] === 'accepted'
                ? SolimaMails::partnerAccepted($application)
                : SolimaMails::partnerRejected($application));
        }

        return response()->json(
            $application->fresh()->load('user:id,name,email,is_active')
        );
    }

    public function destroy(VolunteerApplication $application): JsonResponse
    {
        $application->delete();

        return response()->json(['deleted' => true]);
    }

    /**
     * Téléchargement protégé du CV ou du diplôme.
     */
    public function document(
        VolunteerApplication $application,
        string $type
    ): StreamedResponse {
        abort_unless(in_array($type, ['cv', 'diploma'], true), 404);

        $path = $type === 'cv'
            ? $application->cv_path
            : $application->diploma_path;

        $disk = Storage::disk(
            config('filesystems.volunteer_disk', 's3')
        );

        abort_unless(
            $path && $disk->exists($path),
            404,
            'Document introuvable.'
        );

        return $disk->download(
            $path,
            "{$type}-candidature-{$application->id}.pdf"
        );
    }
}

