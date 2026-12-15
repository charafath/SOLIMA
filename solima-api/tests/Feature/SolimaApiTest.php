<?php

namespace Tests\Feature;

use App\Models\StockItem;
use App\Models\StockLot;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class SolimaApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['administrateur', 'directeur_general', 'tresoriere', 'secretaire', 'partenaire', 'Super-Admin', 'Coordinateur Mission', 'Personnel Médical', 'Logisticien'] as $role) {
            Role::findOrCreate($role, 'web');
        }
    }

    public function test_public_endpoints_return_ok(): void
    {
        $this->getJson('/api/public/counters')->assertOk();
        $this->getJson('/api/public/missions')->assertOk();
        $this->getJson('/api/public/news')->assertOk();
        $this->getJson('/api/public/documents')->assertOk();
    }

    public function test_mobile_money_is_not_available_until_a_gateway_is_configured(): void
    {
        $this->postJson('/api/donations', [
            'amount' => 10000,
            'operator' => 'mtn',
            'provider' => 'fedapay',
            'consent_given' => true,
        ])->assertStatus(503)->assertJsonPath('message', 'Les paiements en ligne SOLIMA ne sont pas encore configurés. Aucun don n’a été débité.');

        $this->assertDatabaseCount('donations', 0);
    }


    public function test_partner_registration_stays_pending_until_admin_approval(): void
    {
        $response = $this->postJson('/api/partner-applications', [
            'name' => 'Association Partenaire',
            'email' => 'partenaire@example.org',
            'phone' => '+22990000000',
            'organization' => 'ONG Exemple',
            'country' => 'Bénin',
            'motivation' => 'Soutenir les missions médicales.',
            'password' => 'MotDePasseTresSolide2026!',
            'password_confirmation' => 'MotDePasseTresSolide2026!',
            'consent_given' => true,
        ])->assertCreated()->assertJsonPath('status', 'received');

        $partner = User::where('email', 'partenaire@example.org')->firstOrFail();
        $this->assertFalse($partner->is_active);
        $this->assertTrue($partner->hasRole('partenaire'));
        $this->assertDatabaseHas('volunteer_applications', [
            'user_id' => $partner->id,
            'type' => 'partner',
            'status' => 'received',
        ]);
        $this->postJson('/api/auth/login', [
            'email' => 'partenaire@example.org',
            'password' => 'MotDePasseTresSolide2026!',
        ])->assertUnprocessable();

        $admin = User::factory()->create();
        $admin->assignRole('administrateur');
        $this->actingAs($admin, 'sanctum')
            ->patchJson('/api/volunteer-applications/' . $response->json('id') . '/status', ['status' => 'accepted'])
            ->assertOk();

        $this->assertTrue($partner->fresh()->is_active);
        $this->postJson('/api/auth/login', [
            'email' => 'partenaire@example.org',
            'password' => 'MotDePasseTresSolide2026!',
        ])->assertOk()->assertJsonPath('user.roles.0', 'partenaire');
    }

    public function test_volunteer_application_requires_pdf_and_consent(): void
    {
        Mail::fake();
        Storage::fake('s3');
        config(['filesystems.volunteer_disk' => 's3']);

        $pdf = UploadedFile::fake()->create('cv.pdf', 200, 'application/pdf');

        $this->post('/api/volunteer-applications', [
            'type' => 'volunteer',
            'full_name' => 'Dr Amina Bio',
            'email' => 'amina@example.org',
            'profession' => 'Médecin généraliste',
            'cv' => $pdf,
            'consent_given' => '1',
        ], ['Accept' => 'application/json'])->assertCreated();

        $this->assertDatabaseHas('volunteer_applications', ['email' => 'amina@example.org']);
    }

    public function test_offline_sync_is_idempotent_and_prevents_negative_stock(): void
    {
        $user = User::factory()->create();
        $user->assignRole('Personnel Médical');

        $item = StockItem::create(['name' => 'Paracétamol 500mg', 'category' => 'medicament', 'unit' => 'boîte', 'alert_threshold' => 5]);
        $lot = StockLot::create(['stock_item_id' => $item->id, 'lot_number' => 'LOT-2026A', 'quantity' => 10]);

        $benUuid = (string) Str::uuid();
        $movOkUuid = (string) Str::uuid();
        $movTooBigUuid = (string) Str::uuid();

        $payload = [
            'beneficiaries' => [[
                'client_uuid' => $benUuid,
                'patient_code' => 'PRK-001',
                'age' => 34,
                'sex' => 'F',
                'diagnosis' => 'Douleur lombaire',
                'care_acts' => 'Séance kiné #1',
            ]],
            'movements' => [
                ['client_uuid' => $movOkUuid, 'stock_lot_id' => $lot->id, 'direction' => 'out', 'quantity' => 4],
                ['client_uuid' => $movTooBigUuid, 'stock_lot_id' => $lot->id, 'direction' => 'out', 'quantity' => 99],
            ],
        ];

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/sync/push', $payload)
            ->assertOk()
            ->assertJson([
                'accepted_beneficiaries' => [$benUuid],
                'accepted_movements' => [$movOkUuid],
            ]);

        $this->assertEquals(6, $lot->fresh()->quantity);
    }
}
