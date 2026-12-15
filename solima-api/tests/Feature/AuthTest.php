<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        foreach (['Super-Admin', 'Coordinateur Mission', 'Personnel Médical', 'Logisticien'] as $role) {
            Role::findOrCreate($role, 'web');
        }
    }

    public function test_user_can_assign_and_read_roles(): void
    {
        $user = User::factory()->create();
        $user->assignRole('Logisticien');

        $this->assertTrue($user->hasRole('Logisticien'));
        $this->assertSame(['Logisticien'], $user->getRoleNames()->all());
    }

    public function test_full_bearer_token_lifecycle(): void
    {
        $user = User::factory()->create(['email' => 'terrain@example.org']);
        $user->assignRole('Personnel Médical');

        $login = $this->postJson('/api/auth/login', [
            'email' => 'terrain@example.org',
            'password' => 'password',
            'device_name' => 'phpunit',
        ])->assertOk()->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'roles']]);

        $token = $login->json('token');

        $this->withToken($token)->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('email', 'terrain@example.org')
            ->assertJsonPath('roles.0', 'Personnel Médical');

        $this->withToken($token)->postJson('/api/auth/logout')->assertOk();
        $this->assertDatabaseCount('personal_access_tokens', 0);

        // Après déconnexion, le jeton révoqué est refusé.
        app('auth')->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_login_rejects_wrong_password(): void
    {
        User::factory()->create(['email' => 'x@example.org']);

        $this->postJson('/api/auth/login', ['email' => 'x@example.org', 'password' => 'wrong'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_protected_routes_return_json_401_without_token(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized()->assertJsonStructure(['message']);
        $this->getJson('/api/stocks')->assertUnauthorized();
        $this->postJson('/api/sync/push', [])->assertUnauthorized();
        $this->postJson('/api/media-posts', [])->assertUnauthorized();
    }

    public function test_unauthenticated_api_call_without_accept_header_is_json_401_not_a_redirect(): void
    {
        $this->call('GET', '/api/auth/me', [], [], [], ['HTTP_AUTHORIZATION' => 'Bearer invalide'])
            ->assertStatus(401)
            ->assertJsonStructure(['message']);
    }

    public function test_role_middleware_returns_403_for_user_without_required_role(): void
    {
        $user = User::factory()->create();
        $user->assignRole('Logisticien');

        // Un logisticien ne peut ni lister les dons ni les candidatures.
        $this->actingAs($user, 'sanctum')->getJson('/api/donations')->assertForbidden();
        $this->actingAs($user, 'sanctum')->getJson('/api/volunteer-applications')->assertForbidden();
        $this->actingAs($user, 'sanctum')->getJson('/api/stocks')->assertOk();
    }
}
