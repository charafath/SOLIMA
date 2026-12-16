<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NewsPost;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/** Emplacements d'images du site, fichiers du disque « database » et commentaires du public. */
class SiteMediaController extends Controller
{
    /** Emplacements existants du site (mêmes clés que frontend/lib/slots.ts). */
    public const SLOTS = [
        'accueil-diapo-1', 'accueil-diapo-2', 'accueil-diapo-3',
        'accueil-soins', 'accueil-reeducation', 'accueil-inclusion',
        'page-actions', 'page-association', 'page-missions', 'page-contact',
        'page-benevoles', 'page-devenir-partenaire', 'page-transparence',
    ];

    /** Sert une photo gardée dans la base (les chemins sont uniques : mise en cache longue). */
    public function file(string $path)
    {
        $file = DB::table('media_files')->where('path', $path)->first(['mime', 'data']);
        abort_unless($file, 404);

        return response(base64_decode($file->data), 200, [
            'Content-Type' => $file->mime,
            'Cache-Control' => 'public, max-age=31536000, immutable',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function slots(): JsonResponse
    {
        $slots = DB::table('site_slots')->get(['key', 'image_path', 'alt'])
            ->mapWithKeys(fn ($s) => [$s->key => ['image_url' => NewsPost::resolveMediaUrl($s->image_path), 'alt' => $s->alt]]);

        return response()->json((object) $slots->all())->header('Cache-Control', 'public, max-age=300');
    }

    /** Remplace l'image d'un emplacement : nouvelle photo envoyée, ou photo déjà publiée dans « Photos & vidéos ». */
    public function updateSlot(Request $request, string $key): JsonResponse
    {
        abort_unless(in_array($key, self::SLOTS, true), 404);
        $data = $request->validate([
            'image' => ['nullable', 'required_without:media_post_id', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'media_post_id' => ['nullable', 'integer'],
            'alt' => ['nullable', 'string', 'max:160'],
        ], ['image.required_without' => 'Choisissez une photo à envoyer ou une photo déjà publiée.']);

        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('solima/site', config('filesystems.media_disk', 'public'));
            $owned = true;
        } else {
            $post = NewsPost::published()->findOrFail($data['media_post_id']);
            $path = $post->getRawOriginal('cover_image_url');
            abort_unless(is_string($path) && $path !== '', 422, 'Cette publication n’a pas de photo.');
            $owned = false;
        }

        $this->forgetOwnedFile($key);
        DB::table('site_slots')->updateOrInsert(['key' => $key], [
            'image_path' => $path, 'owned' => $owned, 'alt' => $data['alt'] ?? null, 'updated_at' => now(), 'created_at' => now(),
        ]);

        return response()->json(['message' => 'Image de l’emplacement mise à jour.', 'image_url' => NewsPost::resolveMediaUrl($path)]);
    }

    /** Revient à l'image d'origine du site. */
    public function resetSlot(string $key): JsonResponse
    {
        abort_unless(in_array($key, self::SLOTS, true), 404);
        $this->forgetOwnedFile($key);
        DB::table('site_slots')->where('key', $key)->delete();

        return response()->json(['message' => 'Image d’origine rétablie.']);
    }

    private function forgetOwnedFile(string $key): void
    {
        $old = DB::table('site_slots')->where('key', $key)->first(['image_path', 'owned']);
        if ($old && $old->owned && ! Str::startsWith($old->image_path, ['http://', 'https://'])) {
            Storage::disk(config('filesystems.media_disk', 'public'))->delete($old->image_path);
        }
    }

    // ----- Commentaires du public -----

    public function comments(NewsPost $post): JsonResponse
    {
        abort_unless($post->is_published, 404);

        return response()->json(DB::table('media_comments')->where('news_post_id', $post->id)->where('status', 'approved')
            ->orderBy('id')->limit(200)->get(['id', 'author_name', 'body', 'created_at']));
    }

    public function comment(Request $request, NewsPost $post): JsonResponse
    {
        abort_unless($post->is_published, 404);
        // Champ piège invisible : rempli seulement par les robots.
        if (filled($request->input('website'))) {
            return response()->json(['message' => 'Merci ! Votre commentaire sera affiché après validation.'], 201);
        }
        $data = $request->validate([
            'author_name' => ['required', 'string', 'min:2', 'max:60'],
            'body' => ['required', 'string', 'min:2', 'max:1000'],
        ]);
        DB::table('media_comments')->insert([
            'news_post_id' => $post->id,
            'author_name' => trim(strip_tags($data['author_name'])),
            'body' => trim(strip_tags($data['body'])),
            'status' => 'pending',
            'created_at' => now(), 'updated_at' => now(),
        ]);

        return response()->json(['message' => 'Merci ! Votre commentaire sera affiché après validation.'], 201);
    }

    public function pendingComments(): JsonResponse
    {
        return response()->json(DB::table('media_comments as c')->join('news_posts as p', 'p.id', '=', 'c.news_post_id')
            ->where('c.status', 'pending')->orderBy('c.id')->limit(200)
            ->get(['c.id', 'c.author_name', 'c.body', 'c.created_at', 'p.title as post_title']));
    }

    public function moderate(Request $request, int $comment): JsonResponse
    {
        $data = $request->validate(['action' => ['required', 'in:approve,delete']]);
        $query = DB::table('media_comments')->where('id', $comment);
        abort_unless($query->exists(), 404);
        $data['action'] === 'approve' ? $query->update(['status' => 'approved', 'updated_at' => now()]) : $query->delete();

        return response()->json(['message' => $data['action'] === 'approve' ? 'Commentaire publié.' : 'Commentaire supprimé.']);
    }
}
