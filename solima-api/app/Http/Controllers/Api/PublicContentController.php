<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NewsPost;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class PublicContentController extends Controller
{
    public function counters(): JsonResponse
    {
        $rows = DB::table('impact_counters')
            ->orderBy('position')
            ->get(['key', 'label', 'value']);

        return response()->json($rows)->header('Cache-Control', 'public, max-age=300');
    }

    public function socials(): JsonResponse
    {
        return response()->json(DB::table('social_links')->orderBy('id')->get(['network', 'url']))->header('Cache-Control', 'public, max-age=300');
    }

    public function missions(): JsonResponse
    {
        $rows = DB::table('missions')
            ->where('is_public', true)
            ->orderByDesc('starts_on')
            ->get(['id', 'title', 'location', 'host_structure', 'starts_on', 'ends_on', 'status', 'summary']);

        return response()->json($rows)->header('Cache-Control', 'public, max-age=300');
    }

    public function news(): JsonResponse
    {
        $rows = NewsPost::query()
            ->published()
            ->orderByDesc('published_at')
            ->limit(6)
            ->get()
            ->map(fn (NewsPost $post) => [
                'id' => $post->id,
                'slug' => $post->slug,
                'title' => $post->title,
                'category' => $post->category,
                'location' => $post->location,
                'excerpt' => $post->excerpt,
                'cover_image_url' => $post->cover_image_url,
                'media_type' => $post->media_type ?? 'image',
                'video_url' => $post->video_url,
                'published_at' => $post->published_at?->toIso8601String(),
            ]);

        return response()->json($rows)->header('Cache-Control', 'public, max-age=300');
    }

    public function documents(): JsonResponse
    {
        $rows = DB::table('public_documents')
            ->orderByDesc('year')
            ->orderByDesc('id')
            ->get(['id', 'title', 'category', 'year', 'file_path']);

        return response()->json($rows)->header('Cache-Control', 'public, max-age=300');
    }
}
