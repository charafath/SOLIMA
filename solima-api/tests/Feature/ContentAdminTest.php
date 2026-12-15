<?php

namespace Tests\Feature;

use App\Models\Mission;
use App\Models\NewsPost;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ContentAdminTest extends TestCase
{
    use RefreshDatabase;

    private function as(string $role): static
    {
        $user = User::factory()->create();
        $user->assignRole(Role::findOrCreate($role, 'web'));
        return $this->actingAs($user, 'sanctum');
    }

    public function test_only_admin_and_secretary_manage_content(): void
    {
        $this->as('secretaire')->getJson('/api/admin/content')->assertOk()->assertJsonStructure(['counters', 'documents', 'missions', 'news']);
        $this->as('tresoriere')->getJson('/api/admin/content')->assertForbidden();
    }

    public function test_counter_update(): void
    {
        DB::table('impact_counters')->insert(['key' => 'patients', 'label' => 'Patients', 'value' => 0, 'position' => 1]);
        $this->as('administrateur')->putJson('/api/admin/content/counters/patients', ['value' => 37])->assertOk();
        $this->assertSame(37, (int) DB::table('impact_counters')->where('key', 'patients')->value('value'));
        $this->as('administrateur')->putJson('/api/admin/content/counters/inconnu', ['value' => 1])->assertNotFound();
    }

    public function test_document_upload_then_delete(): void
    {
        Storage::fake('public');
        $id = $this->as('administrateur')->post('/api/admin/content/documents', [
            'title' => 'Rapport moral 2026', 'category' => 'rapport_moral', 'year' => 2026,
            'file' => UploadedFile::fake()->create('rapport.pdf', 100, 'application/pdf'),
        ], ['Accept' => 'application/json'])->assertCreated()->json('id');

        $this->getJson('/api/public/documents')->assertJsonPath('0.title', 'Rapport moral 2026');
        $this->assertCount(1, Storage::disk('public')->allFiles('solima/documents'));

        $this->as('administrateur')->deleteJson("/api/admin/content/documents/{$id}")->assertOk();
        $this->assertCount(0, Storage::disk('public')->allFiles('solima/documents'));
    }

    public function test_document_must_be_pdf(): void
    {
        Storage::fake('public');
        $this->as('administrateur')->post('/api/admin/content/documents', [
            'title' => 'X', 'category' => 'statuts', 'file' => UploadedFile::fake()->create('x.exe', 10),
        ], ['Accept' => 'application/json'])->assertStatus(422);
    }

    public function test_mission_and_news_publication_toggle(): void
    {
        $mission = Mission::create(['title' => 'M', 'location' => 'Parakou', 'starts_on' => '2027-01-01', 'ends_on' => '2027-01-10', 'status' => 'planned', 'is_public' => true]);
        $this->as('administrateur')->patchJson("/api/admin/content/missions/{$mission->id}", ['is_public' => false])->assertOk();
        $this->getJson('/api/public/missions')->assertJsonCount(0);

        $post = NewsPost::create(['title' => 'N', 'slug' => 'n', 'excerpt' => 'e', 'is_published' => true, 'published_at' => now()]);
        $this->as('secretaire')->patchJson("/api/admin/content/news/{$post->id}", ['is_published' => false])->assertOk();
        $this->getJson('/api/public/news')->assertJsonCount(0);
    }
}
