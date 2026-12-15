<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class DashboardAndPartnersTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        $admin = User::factory()->create();
        $admin->assignRole(Role::findOrCreate('administrateur', 'web'));
        return $admin;
    }

    public function test_dashboard_summary_returns_roles_and_stats(): void
    {
        $this->actingAs($this->admin(), 'sanctum')->getJson('/api/dashboard/summary')
            ->assertOk()
            ->assertJsonPath('user.roles', ['administrateur'])
            ->assertJsonStructure(['stats' => ['missions_total', 'partner_applications_pending']]);
    }

    public function test_admin_creates_account_and_others_cannot(): void
    {
        $this->actingAs($this->admin(), 'sanctum')
            ->postJson('/api/admin/users', ['name' => 'DG', 'email' => 'dg@example.org', 'role' => 'directeur_general'])
            ->assertCreated();
        $this->assertTrue(User::where('email', 'dg@example.org')->first()->hasRole('directeur_general'));

        $other = User::factory()->create();
        $other->assignRole(Role::findOrCreate('secretaire', 'web'));
        $this->actingAs($other, 'sanctum')
            ->postJson('/api/admin/users', ['name' => 'X', 'email' => 'x@example.org', 'role' => 'tresoriere'])
            ->assertForbidden();
    }

    public function test_partner_registration_validation_then_login(): void
    {
        $id = $this->postJson('/api/partner-applications', [
            'name' => 'ONG Test', 'email' => 'ong@example.org', 'country' => 'Bénin',
            'motivation' => 'Partenariat', 'password' => 'motdepasse-solide',
            'password_confirmation' => 'motdepasse-solide', 'consent_given' => true,
        ])->assertCreated()->assertJsonPath('status', 'received')->json('id');

        $login = ['email' => 'ong@example.org', 'password' => 'motdepasse-solide', 'device_name' => 'phpunit'];
        $this->postJson('/api/auth/login', $login)->assertStatus(422);

        $admin = $this->admin();
        $this->actingAs($admin, 'sanctum')->getJson('/api/partner-applications')
            ->assertOk()->assertJsonPath('data.0.status', 'received');
        $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/volunteer-applications/{$id}/status", ['status' => 'accepted'])
            ->assertOk();

        $this->postJson('/api/auth/login', $login)->assertOk()->assertJsonPath('user.roles', ['partenaire']);
    }

    public function test_deactivated_account_is_blocked_with_existing_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('phpunit')->plainTextToken;
        $user->update(['is_active' => false]);

        $this->withToken($token)->getJson('/api/auth/me')->assertForbidden();
    }
}
