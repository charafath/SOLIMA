<?php

namespace Tests\Feature;

use App\Models\Donation;
use App\Models\NewsPost;
use App\Models\StockItem;
use App\Models\StockLot;
use App\Models\User;
use App\Models\VolunteerApplication;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ModulesTest extends TestCase
{
    use RefreshDatabase;

    private function userWith(string $role): User
    {
        Role::findOrCreate($role, 'web');
        $u = User::factory()->create();
        $u->assignRole($role);

        return $u;
    }

    public function test_stock_item_creation_and_negative_movement_is_refused(): void
    {
        $log = $this->userWith('Logisticien');

        $item = $this->actingAs($log, 'sanctum')->postJson('/api/stocks/items', [
            'name' => 'Béquilles', 'category' => 'orthopedie', 'unit' => 'paire', 'alert_threshold' => 2,
            'lot_number' => 'L1', 'initial_quantity' => 3,
        ])->assertCreated();

        $lotId = $item->json('lots.0.id');

        $this->actingAs($log, 'sanctum')->postJson('/api/stocks/movements', [
            'stock_lot_id' => $lotId, 'direction' => 'out', 'quantity' => 10,
        ])->assertStatus(422);
        $this->assertSame(3, StockLot::find($lotId)->quantity);

        $this->actingAs($log, 'sanctum')->postJson('/api/stocks/movements', [
            'stock_lot_id' => $lotId, 'direction' => 'out', 'quantity' => 2,
        ])->assertCreated();
        $this->assertSame(1, StockLot::find($lotId)->quantity);

        $this->actingAs($log, 'sanctum')->getJson('/api/stocks')->assertOk()->assertJsonPath('0.is_low', true);
    }

    public function test_missions_and_beneficiaries_are_protected_by_role(): void
    {
        $coord = $this->userWith('Coordinateur Mission');
        $medical = $this->userWith('Personnel Médical');
        $log = $this->userWith('Logisticien');

        $mission = [
            'title' => 'Mission test', 'location' => 'Parakou', 'starts_on' => '2027-02-01',
            'ends_on' => '2027-02-10', 'status' => 'planned', 'is_public' => true,
        ];
        $this->actingAs($coord, 'sanctum')->postJson('/api/missions', $mission)->assertCreated();
        $this->actingAs($log, 'sanctum')->postJson('/api/missions', $mission)->assertForbidden();

        $this->actingAs($log, 'sanctum')->getJson('/api/beneficiaries')->assertForbidden();
        $this->actingAs($medical, 'sanctum')->postJson('/api/beneficiaries', [
            'patient_code' => 'PRK-777', 'age' => 30, 'sex' => 'F', 'diagnosis' => 'Lombalgie',
        ])->assertCreated();
        $this->actingAs($medical, 'sanctum')->getJson('/api/beneficiaries')->assertOk()->assertJsonPath('data.0.patient_code', 'PRK-777');
    }

    public function test_volunteer_documents_are_downloadable_only_by_coordination(): void
    {
        Storage::fake('s3');
        config(['filesystems.volunteer_disk' => 's3']);
        Storage::disk('s3')->put('volunteers/cv/x.pdf', '%PDF-1.4 test');

        $app = VolunteerApplication::create([
            'type' => 'volunteer', 'full_name' => 'Dr Test', 'email' => 't@example.org', 'profession' => 'Médecin',
            'cv_path' => 'volunteers/cv/x.pdf', 'consent_given' => true, 'consent_at' => now(), 'status' => 'received',
        ]);

        $this->actingAs($this->userWith('Coordinateur Mission'), 'sanctum')
            ->get("/api/volunteer-applications/{$app->id}/documents/cv")->assertOk();
        $this->actingAs($this->userWith('Coordinateur Mission'), 'sanctum')
            ->getJson("/api/volunteer-applications/{$app->id}/documents/diploma")->assertNotFound();
        $this->actingAs($this->userWith('Logisticien'), 'sanctum')
            ->getJson("/api/volunteer-applications/{$app->id}/documents/cv")->assertForbidden();
    }

    public function test_media_post_deletion_removes_files_and_is_restricted(): void
    {
        Storage::fake('public');
        Storage::disk('public')->put('solima/media/a.png', 'x');
        $post = NewsPost::create([
            'title' => 'À supprimer', 'slug' => 'a-supprimer', 'excerpt' => 'x', 'media_type' => 'image',
            'cover_image_url' => 'solima/media/a.png', 'is_published' => true, 'published_at' => now(),
        ]);

        $this->actingAs($this->userWith('Personnel Médical'), 'sanctum')->deleteJson("/api/media-posts/{$post->id}")->assertForbidden();
        $this->actingAs($this->userWith('Coordinateur Mission'), 'sanctum')->deleteJson("/api/media-posts/{$post->id}")->assertOk();

        $this->assertDatabaseMissing('news_posts', ['id' => $post->id]);
        Storage::disk('public')->assertMissing('solima/media/a.png');
    }

    public function test_csv_export_neutralises_spreadsheet_formulas(): void
    {
        Donation::create([
            'reference' => 'ref-1', 'amount' => 1000, 'currency' => 'XOF', 'operator' => 'mtn', 'provider' => 'fedapay',
            'status' => 'pending', 'donor_name' => '=HYPERLINK("http://evil")', 'consent_given' => true,
        ]);

        $csv = $this->actingAs($this->userWith('Super-Admin'), 'sanctum')->get('/api/reports/csv/donations')->streamedContent();
        $this->assertStringContainsString("'=HYPERLINK", $csv);
        $this->assertStringNotContainsString(';=HYPERLINK', $csv);
    }

    public function test_stock_alerts_command_is_scheduled_daily(): void
    {
        $events = collect(app(Schedule::class)->events())->map(fn ($e) => $e->command)->implode(' ');
        $this->assertStringContainsString('stock:alerts', $events);
    }

    public function test_webhook_secret_is_read_from_services_config(): void
    {
        $this->assertArrayHasKey('webhook_secret', config('services.fedapay'));
        $this->assertArrayHasKey('webhook_secret', config('services.kkiapay'));
    }
}
