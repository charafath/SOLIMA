<?php

namespace Tests\Feature;

use App\Models\Donation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class DonationPledgeTest extends TestCase
{
    use RefreshDatabase;

    private function pledge(array $overrides = [])
    {
        return $this->postJson('/api/donations/pledge', $overrides + [
            'amount' => 25000, 'donor_name' => 'Awa D.', 'donor_email' => 'awa@example.org', 'consent_given' => true,
        ]);
    }

    public function test_pledge_is_recorded_without_any_payment(): void
    {
        $this->pledge()->assertCreated()->assertJsonStructure(['reference', 'message']);
        $this->assertDatabaseHas('donations', ['provider' => 'promesse', 'status' => 'pledged', 'amount' => 25000, 'paid_at' => null]);
    }

    public function test_pledge_requires_consent_and_minimum_amount(): void
    {
        $this->pledge(['consent_given' => false])->assertStatus(422);
        $this->pledge(['amount' => 100])->assertStatus(422);
        $this->assertDatabaseCount('donations', 0);
    }

    public function test_treasurer_marks_pledge_received_and_it_counts_as_paid(): void
    {
        $this->pledge();
        $donation = Donation::first();
        $treasurer = User::factory()->create();
        $treasurer->assignRole(Role::findOrCreate('tresoriere', 'web'));

        $this->actingAs($treasurer, 'sanctum')->getJson('/api/dashboard/summary')->assertJsonPath('stats.donations_pending', 1);
        $this->actingAs($treasurer, 'sanctum')->patchJson("/api/donations/{$donation->id}/settle", ['status' => 'approved'])->assertOk();

        $this->assertNotNull($donation->fresh()->paid_at);
        $this->actingAs($treasurer, 'sanctum')->getJson('/api/dashboard/summary')
            ->assertJsonPath('stats.donations_paid', 25000)->assertJsonPath('stats.donations_pending', 0);
        // déjà traitée : impossible de la confirmer deux fois
        $this->actingAs($treasurer, 'sanctum')->patchJson("/api/donations/{$donation->id}/settle", ['status' => 'canceled'])->assertStatus(422);
    }

    public function test_only_finance_roles_can_settle(): void
    {
        $this->pledge();
        $user = User::factory()->create();
        $user->assignRole(Role::findOrCreate('secretaire', 'web'));
        $this->actingAs($user, 'sanctum')->patchJson('/api/donations/'.Donation::first()->id.'/settle', ['status' => 'approved'])->assertForbidden();
    }
}
