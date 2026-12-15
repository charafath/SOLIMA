<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ReportsTest extends TestCase
{
    use RefreshDatabase;

    private function userWith(string $role): User
    {
        Role::findOrCreate($role, 'web');
        $u = User::factory()->create();
        $u->assignRole($role);

        return $u;
    }

    public function test_csv_exports_are_limited_by_role(): void
    {
        $logisticien = $this->userWith('Logisticien');
        $this->actingAs($logisticien, 'sanctum')->get('/api/reports/csv/stocks')->assertOk();
        $this->actingAs($logisticien, 'sanctum')->getJson('/api/reports/csv/beneficiaries')->assertForbidden();
        $this->actingAs($logisticien, 'sanctum')->getJson('/api/reports/csv/donations')->assertForbidden();

        $medical = $this->userWith('Personnel Médical');
        $this->actingAs($medical, 'sanctum')->getJson('/api/reports/csv/donations')->assertForbidden();
    }

    public function test_admin_gets_csv_and_a_valid_pdf_summary(): void
    {
        $admin = $this->userWith('Super-Admin');

        $csv = $this->actingAs($admin, 'sanctum')->get('/api/reports/csv/donations');
        $csv->assertOk();
        $this->assertStringContainsString('Référence', $csv->streamedContent());

        $pdf = $this->actingAs($admin, 'sanctum')->get('/api/reports/pdf/summary');
        $pdf->assertOk()->assertHeader('Content-Type', 'application/pdf');
        $this->assertStringStartsWith('%PDF-1.4', $pdf->getContent());
    }
}
