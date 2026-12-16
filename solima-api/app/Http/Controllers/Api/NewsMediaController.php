<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NewsPost;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class NewsMediaController extends Controller
{
    /** Fil public photos / galeries / vidéos (publications visibles uniquement). */
    public function index(): JsonResponse
    {
        $posts = NewsPost::query()
            ->published()
            ->withCount(['comments as comments_count' => fn ($q) => $q->where('status', 'approved')])
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->limit(60)
            ->get()
            ->map(fn (NewsPost $post) => $post->toMediaArray())
            // Le fil est visuel : on écarte les actualités purement textuelles (aucune photo ni vidéo exploitable).
            ->filter(fn (array $m) => match ($m['media_type']) {
                'video' => ! empty($m['video_url']),
                'gallery' => ! empty($m['gallery_urls']),
                default => ! empty($m['cover_image_url']),
            })
            ->values();

        return response()->json(['data' => $posts])->header('Cache-Control', 'public, max-age=60');
    }

    /** Publication terrain (authentifiée) : 1 photo, une galerie ou une vidéo + légende courte. */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'excerpt' => ['nullable', 'string', 'max:280'],
            'body' => ['nullable', 'string', 'max:5000'],
            'location' => ['nullable', 'string', 'max:120'],
            'media_type' => ['required', 'in:image,video,gallery'],
            'video_url' => [
                'nullable', 'required_if:media_type,video', 'url:http,https', 'max:500',
                function (string $attribute, mixed $value, \Closure $fail) {
                    $host = strtolower((string) parse_url((string) $value, PHP_URL_HOST));
                    $path = strtolower((string) parse_url((string) $value, PHP_URL_PATH));
                    $known = preg_match('/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com|vimeo\.com)$/', $host) === 1;
                    $file = preg_match('/\.(mp4|webm|ogg)$/', $path) === 1;
                    if (! $known && ! $file) {
                        $fail('Le lien vidéo doit être YouTube, Vimeo ou un fichier .mp4/.webm/.ogg.');
                    }
                },
            ],
            'cover_image' => ['nullable', 'required_if:media_type,image', 'image', 'max:5120'],
            'gallery_files' => ['nullable', 'required_if:media_type,gallery', 'array', 'min:1', 'max:8'],
            'gallery_files.*' => ['image', 'max:5120'],
            'gallery_urls' => ['nullable', 'array', 'max:8'],
            'gallery_urls.*' => ['url:http,https', 'max:500'],
        ]);

        $disk = config('filesystems.media_disk', 'public');

        $coverPath = $request->hasFile('cover_image')
            ? $request->file('cover_image')->store('solima/media', $disk)
            : null;

        $galleryPaths = array_values($validated['gallery_urls'] ?? []);
        foreach ($request->file('gallery_files', []) as $file) {
            $galleryPaths[] = $file->store('solima/gallery', $disk);
        }

        $caption = trim((string) ($validated['excerpt'] ?? ''));
        if ($caption === '') {
            $caption = Str::limit(trim((string) ($validated['body'] ?? '')), 150, '') ?: $validated['title'];
        }

        $post = NewsPost::create([
            'title' => $validated['title'],
            'slug' => (Str::slug($validated['title']) ?: 'action-solima').'-'.Str::lower(Str::random(5)),
            'category' => 'Terrain',
            'location' => $validated['location'] ?? null,
            'excerpt' => $caption,
            'body' => $validated['body'] ?? $caption,
            'cover_image_url' => $coverPath ?? ($galleryPaths[0] ?? null),
            'media_type' => $validated['media_type'],
            'video_url' => $validated['video_url'] ?? null,
            'gallery_urls' => $galleryPaths,
            'is_published' => true,
            'published_at' => now(),
        ]);

        return response()->json([
            'message' => 'Publication média enregistrée.',
            'data' => $post->toMediaArray(),
        ], 201);
    }

    /** Modification d'une publication : textes, date et, si fournie, nouvelle image (l'ancienne est supprimée). */
    public function update(Request $request, NewsPost $post): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:140'],
            'excerpt' => ['nullable', 'string', 'max:280'],
            'category' => ['nullable', 'string', 'max:60'],
            'location' => ['nullable', 'string', 'max:120'],
            'published_at' => ['nullable', 'date'],
            'cover_image' => ['nullable', 'image', 'max:5120'],
        ]);

        if ($request->hasFile('cover_image')) {
            $disk = config('filesystems.media_disk', 'public');
            $old = $post->getRawOriginal('cover_image_url');
            $post->cover_image_url = $request->file('cover_image')->store('solima/media', $disk);
            if (is_string($old) && ! Str::startsWith($old, ['http://', 'https://']) && ! in_array($old, (array) $post->gallery_urls, true)) {
                Storage::disk($disk)->delete($old);
                self::releaseSlots([$old]);
            }
        }

        $post->fill([
            'title' => $validated['title'],
            'excerpt' => $validated['excerpt'] ?? $post->excerpt,
            'category' => $validated['category'] ?? $post->category,
            'location' => $validated['location'] ?? null,
            'published_at' => $validated['published_at'] ?? $post->published_at,
        ])->save();

        return response()->json(['message' => 'Publication mise à jour.', 'data' => $post->fresh()->toMediaArray()]);
    }

    /** Suppression d'une publication et de ses fichiers (réservée à la coordination). */
    public function destroy(NewsPost $post): JsonResponse
    {
        $disk = Storage::disk(config('filesystems.media_disk', 'public'));
        $paths = array_merge([$post->getRawOriginal('cover_image_url')], (array) $post->gallery_urls);
        foreach (array_unique(array_filter($paths, 'is_string')) as $path) {
            if (! Str::startsWith($path, ['http://', 'https://'])) {
                $disk->delete($path);
            }
        }
        self::releaseSlots($paths);
        $post->delete();

        return response()->json(['deleted' => true]);
    }

    /** Un emplacement qui reprenait une photo supprimée revient à son image d’origine (pas d’image cassée sur le site). */
    private static function releaseSlots(array $paths): void
    {
        DB::table('site_slots')->where('owned', false)->whereIn('image_path', array_filter($paths, 'is_string'))->delete();
    }
}
