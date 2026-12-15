<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Mission;
use App\Models\NewsPost;
use App\Models\PublicDocument;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/** Gestion du contenu public du site (compteurs, documents, missions, actualités) par l'administration. */
class ContentAdminController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json([
            'counters' => DB::table('impact_counters')->orderBy('position')->get(['key', 'label', 'value']),
            'documents' => PublicDocument::orderByDesc('year')->orderByDesc('id')->get(['id', 'title', 'category', 'year', 'file_path']),
            'missions' => Mission::orderByDesc('starts_on')->get(['id', 'title', 'location', 'starts_on', 'status', 'is_public']),
            'news' => NewsPost::orderByDesc('published_at')->get(['id', 'title', 'category', 'location', 'excerpt', 'cover_image_url', 'is_published', 'published_at']),
        ]);
    }

    public function updateCounter(Request $request, string $key): JsonResponse
    {
        $data = $request->validate(['value' => ['required', 'integer', 'min:0', 'max:10000000']]);
        $updated = DB::table('impact_counters')->where('key', $key)->update(['value' => $data['value'], 'updated_at' => now()]);
        abort_if($updated === 0, 404);

        return response()->json(['key' => $key, 'value' => $data['value']]);
    }

    public function storeDocument(Request $request): JsonResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'category' => ['required', 'in:statuts,rapport_moral,bilan_financier'],
            'year' => ['nullable', 'integer', 'min:2000', 'max:2100'],
            'file' => ['required', 'file', 'mimes:pdf', 'max:20480'],
        ]);

        $disk = config('filesystems.media_disk', 'public');
        $path = $request->file('file')->store('solima/documents', $disk);

        $doc = PublicDocument::create([
            'title' => $data['title'],
            'category' => $data['category'],
            'year' => $data['year'] ?? null,
            'file_path' => Storage::disk($disk)->url($path),
        ]);

        return response()->json($doc, 201);
    }

    public function destroyDocument(PublicDocument $document): JsonResponse
    {
        // Seuls les fichiers téléversés ici sont supprimés du disque ; les anciens chemins /docs/... ne pointent vers rien côté API.
        $marker = '/storage/solima/documents/';
        if (($pos = strpos($document->file_path, $marker)) !== false) {
            Storage::disk(config('filesystems.media_disk', 'public'))->delete('solima/documents/'.substr($document->file_path, $pos + strlen($marker)));
        }
        $document->delete();

        return response()->json(['deleted' => true]);
    }

    public function toggleMission(Request $request, Mission $mission): JsonResponse
    {
        $mission->update($request->validate(['is_public' => ['required', 'boolean']]));

        return response()->json($mission->only(['id', 'is_public']));
    }

    public function toggleNews(Request $request, NewsPost $post): JsonResponse
    {
        $data = $request->validate(['is_published' => ['required', 'boolean']]);
        $post->is_published = $data['is_published'];
        $post->published_at ??= now();
        $post->save();

        return response()->json($post->only(['id', 'is_published']));
    }
}
