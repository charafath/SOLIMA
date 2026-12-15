<?php

namespace Tests\Feature;

use App\Models\NewsPost;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class MediaFeedTest extends TestCase
{
    use RefreshDatabase;

    /** PNG 1x1 valide : évite la dépendance à l'extension GD (UploadedFile::fake()->image). */
    private function png(string $name = 'photo.png'): UploadedFile
    {
        return UploadedFile::fake()->createWithContent(
            $name,
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')
        );
    }

    private function fieldUser(string $role = 'Personnel Médical'): User
    {
        Role::findOrCreate($role, 'web');
        $user = User::factory()->create();
        $user->assignRole($role);

        return $user;
    }

    public function test_media_feed_is_public_and_only_lists_published_posts(): void
    {
        NewsPost::create([
            'title' => 'Distribution Parakou', 'slug' => 'distribution-parakou', 'excerpt' => 'Béquilles remises.',
            'media_type' => 'video', 'video_url' => 'https://youtu.be/abc123', 'is_published' => true, 'published_at' => now(),
        ]);
        NewsPost::create([
            'title' => 'Brouillon', 'slug' => 'brouillon', 'excerpt' => 'Non publié.',
            'media_type' => 'image', 'is_published' => false,
        ]);

        $this->getJson('/api/public/media-feed')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'distribution-parakou')
            ->assertJsonPath('data.0.media_type', 'video')
            ->assertJsonPath('data.0.video_url', 'https://youtu.be/abc123');
    }

    public function test_text_only_news_are_excluded_from_the_visual_feed(): void
    {
        NewsPost::create(['title' => 'Texte seul', 'slug' => 'texte-seul', 'excerpt' => 'x', 'media_type' => 'image', 'is_published' => true, 'published_at' => now()]);

        $this->getJson('/api/public/media-feed')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_authenticated_user_can_publish_a_gallery(): void
    {
        Storage::fake('public');

        $res = $this->actingAs($this->fieldUser(), 'sanctum')->post('/api/media-posts', [
            'title' => 'Séance de rééducation',
            'excerpt' => 'Première séance du groupe.',
            'media_type' => 'gallery',
            'cover_image' => $this->png('cover.png'),
            'gallery_files' => [$this->png('a.png'), $this->png('b.png')],
        ], ['Accept' => 'application/json'])->assertCreated();

        $res->assertJsonPath('data.media_type', 'gallery');
        $this->assertCount(3, $res->json('data.gallery_urls'));
        $this->assertStringStartsWith('http', $res->json('data.cover_image_url'));
        $this->assertCount(3, Storage::disk('public')->allFiles());
        $this->assertDatabaseHas('news_posts', ['title' => 'Séance de rééducation', 'media_type' => 'gallery', 'is_published' => true]);

        // Le nouvel élément apparaît dans le fil public.
        $this->getJson('/api/public/media-feed')->assertJsonCount(1, 'data');
    }

    public function test_publish_requires_the_media_matching_the_chosen_format(): void
    {
        $user = $this->fieldUser();

        $this->actingAs($user, 'sanctum')->postJson('/api/media-posts', ['title' => 'Sans vidéo', 'media_type' => 'video'])
            ->assertStatus(422)->assertJsonValidationErrors('video_url');

        $this->actingAs($user, 'sanctum')->postJson('/api/media-posts', ['title' => 'Sans photo', 'media_type' => 'image'])
            ->assertStatus(422)->assertJsonValidationErrors('cover_image');

        $this->actingAs($user, 'sanctum')->postJson('/api/media-posts', [
            'title' => 'Lien douteux', 'media_type' => 'video', 'video_url' => 'https://example.com/page.html',
        ])->assertStatus(422)->assertJsonValidationErrors('video_url');
    }

    public function test_video_post_accepts_youtube_vimeo_and_mp4_links(): void
    {
        $user = $this->fieldUser();

        foreach (['https://www.youtube.com/watch?v=abc', 'https://vimeo.com/12345', 'https://cdn.example.org/clip.mp4'] as $url) {
            $this->actingAs($user, 'sanctum')->postJson('/api/media-posts', [
                'title' => 'Vidéo terrain', 'media_type' => 'video', 'video_url' => $url,
            ])->assertCreated()->assertJsonPath('data.video_url', $url);
        }
    }

    public function test_publish_is_refused_without_token_or_without_team_role(): void
    {
        $this->postJson('/api/media-posts', ['title' => 'X', 'media_type' => 'video', 'video_url' => 'https://youtu.be/a'])
            ->assertUnauthorized();

        $outsider = User::factory()->create(); // connecté mais sans rôle d'équipe
        $this->actingAs($outsider, 'sanctum')
            ->postJson('/api/media-posts', ['title' => 'X', 'media_type' => 'video', 'video_url' => 'https://youtu.be/a'])
            ->assertForbidden();
    }

    public function test_news_posts_columns_exist_after_migrations(): void
    {
        foreach (['media_type', 'video_url', 'gallery_urls', 'cover_image_url'] as $col) {
            $this->assertTrue(\Illuminate\Support\Facades\Schema::hasColumn('news_posts', $col), "colonne manquante : {$col}");
        }
    }
}
