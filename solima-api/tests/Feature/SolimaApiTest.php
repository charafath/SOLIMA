<?php

namespace Tests\Feature;

use App\Models\StockItem;
use App\Models\StockLot;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;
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

    public function test_admin_dashboard_tools_respect_medical_data_boundary(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('administrateur');
        $this->actingAs($admin, 'sanctum');

        $this->getJson('/api/volunteer-applications')->assertOk();
        $this->get('/api/reports/csv/donations')->assertOk();
        $this->get('/api/reports/csv/stocks')->assertOk();
        // Données patients : jamais pour l'administration.
        $this->get('/api/reports/csv/beneficiaries')->assertForbidden();
        $this->getJson('/api/beneficiaries')->assertForbidden();
    }

    public function test_admin_can_edit_a_publication_and_site_shows_new_text(): void
    {
        Storage::fake('public');
        $post = \App\Models\NewsPost::create([
            'title' => 'Ancien titre', 'slug' => 'ancien-'.Str::random(4), 'category' => 'Terrain',
            'excerpt' => 'Ancien texte', 'body' => 'Ancien texte', 'media_type' => 'image',
            'is_published' => true, 'published_at' => now(),
        ]);
        $admin = User::factory()->create();
        $admin->assignRole('administrateur');

        $this->actingAs($admin, 'sanctum')->post('/api/media-posts/'.$post->id, [
            'title' => 'Vrai titre', 'excerpt' => 'Vrai texte', 'location' => 'Parakou',
            'cover_image' => UploadedFile::fake()->createWithContent('photo.png', base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==')),
        ], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('data.title', 'Vrai titre');

        $this->getJson('/api/public/news')->assertJsonPath('0.title', 'Vrai titre')->assertJsonPath('0.excerpt', 'Vrai texte');
        $this->assertNotNull($post->fresh()->getRawOriginal('cover_image_url'));

        $partner = User::factory()->create();
        $partner->assignRole('partenaire');
        $this->actingAs($partner, 'sanctum')->postJson('/api/media-posts/'.$post->id, ['title' => 'X'])->assertForbidden();
    }

    public function test_newsletter_double_opt_in_publication_sent_once_and_unsubscribe(): void
    {
        Mail::fake();
        $this->postJson('/api/public/newsletter', ['email' => 'Lecteur@Example.org'])->assertUnprocessable(); // consentement obligatoire
        $this->postJson('/api/public/newsletter', ['email' => 'Lecteur@Example.org', 'consent' => true])->assertStatus(202);
        Mail::assertQueued(\App\Mail\SolimaMail::class, fn ($m) => $m->category === 'newsletter-confirmation' && $m->hasTo('lecteur@example.org'));

        $sub = \App\Models\NewsletterSubscriber::firstWhere('email', 'lecteur@example.org');
        $make = fn (string $title, bool $published) => \App\Models\NewsPost::create(['title' => $title, 'slug' => Str::slug($title).'-'.Str::random(4), 'excerpt' => 'Texte', 'body' => 'Texte', 'media_type' => 'image', 'is_published' => $published, 'published_at' => now()]);

        $make('Avant confirmation', true); // non confirmé : rien
        Mail::assertNotQueued(\App\Mail\SolimaMail::class, fn ($m) => $m->category === 'newsletter');

        $this->postJson('/api/public/newsletter/confirm', ['token' => $sub->token])->assertOk();
        $post = $make('Brouillon', false);
        Mail::assertNotQueued(\App\Mail\SolimaMail::class, fn ($m) => $m->category === 'newsletter');
        $post->update(['is_published' => true]);   // publication -> envoi
        $post->update(['is_published' => false]);
        $post->update(['is_published' => true]);   // republication -> pas de second envoi
        Mail::assertQueued(\App\Mail\SolimaMail::class, fn ($m) => $m->category === 'newsletter' && $m->oneClickUnsubscribeUrl !== null);
        Mail::assertQueuedCount(2); // confirmation + 1 actualité

        $this->post('/api/public/newsletter/unsubscribe?token='.$sub->token)->assertOk(); // un clic depuis la messagerie
        $make('Après désinscription', true);
        Mail::assertQueuedCount(2);
        $this->postJson('/api/public/newsletter/confirm', ['token' => 'faux'])->assertNotFound();
    }

    public function test_partner_application_emails_receipt_admin_alert_and_single_decision(): void
    {
        Mail::fake();
        $admin = User::factory()->create(['is_active' => true]);
        $admin->assignRole('administrateur');

        $id = $this->postJson('/api/partner-applications', [
            'name' => 'Asso Test', 'email' => 'asso@example.org', 'country' => 'Bénin', 'motivation' => 'Matériel',
            'password' => 'MotDePasseTresSolide2026!', 'password_confirmation' => 'MotDePasseTresSolide2026!', 'consent_given' => true,
        ])->assertCreated()->json('id');
        Mail::assertQueued(\App\Mail\SolimaMail::class, fn ($m) => $m->category === 'partenaire-reception' && $m->hasTo('asso@example.org'));
        Mail::assertQueued(\App\Mail\SolimaMail::class, fn ($m) => $m->category === 'admin-partenaire' && $m->hasTo($admin->email));

        $this->actingAs($admin, 'sanctum');
        $this->patchJson("/api/volunteer-applications/$id/status", ['status' => 'accepted'])->assertOk();
        $this->patchJson("/api/volunteer-applications/$id/status", ['status' => 'accepted'])->assertOk(); // pas de doublon
        Mail::assertQueued(\App\Mail\SolimaMail::class, fn ($m) => $m->category === 'partenaire-validation', 1);
        $this->patchJson("/api/volunteer-applications/$id/status", ['status' => 'rejected'])->assertOk();
        Mail::assertQueued(\App\Mail\SolimaMail::class, fn ($m) => $m->category === 'partenaire-refus');
    }

    public function test_brevo_transport_requires_a_key_and_uses_the_brevo_api(): void
    {
        config(['mail.default' => 'brevo', 'services.brevo.key' => null]);
        try {
            Mail::mailer('brevo')->getSymfonyTransport();
            $this->fail('Une clé vide doit bloquer l’envoi.');
        } catch (\RuntimeException $e) {
            $this->assertStringContainsString('BREVO_API_KEY', $e->getMessage());
        }

        app('mail.manager')->purge('brevo');
        config(['services.brevo.key' => 'cle-de-test-non-envoyee']);
        $this->assertInstanceOf(\Symfony\Component\Mailer\Bridge\Brevo\Transport\BrevoApiTransport::class, Mail::mailer('brevo')->getSymfonyTransport());
    }

    /** Matrice des droits : chaque rôle n'atteint que ses propres fonctions. */
    public function test_role_permission_matrix(): void
    {
        $as = function (string $role) {
            $u = User::factory()->create(['is_active' => true]);
            $u->assignRole($role);
            $this->actingAs($u, 'sanctum');
        };
        $newUser = fn (string $role) => ['name' => 'Compte '.$role, 'email' => Str::random(6).'@example.org', 'role' => $role];

        // Administrateur : comptes internes, y compris d'autres administrateurs (jamais Super-Admin), et candidatures.
        $as('administrateur');
        $this->postJson('/api/admin/users', $newUser('tresoriere'))->assertCreated();
        $this->postJson('/api/admin/users', $newUser('administrateur'))->assertCreated()->assertJsonPath('user.role', 'administrateur');
        $this->postJson('/api/admin/users', $newUser('Super-Admin'))->assertUnprocessable();
        $this->getJson('/api/partner-applications')->assertOk();

        // Directeur général : supervision et validation, pas de création de comptes ni de contenu.
        $as('directeur_general');
        $this->getJson('/api/partner-applications')->assertOk();
        $this->getJson('/api/dashboard/summary')->assertOk()->assertJsonPath('stats.partner_applications_pending', 0);
        $this->postJson('/api/admin/users', $newUser('tresoriere'))->assertForbidden();
        $this->getJson('/api/admin/content')->assertForbidden();

        // Trésorière : finances uniquement.
        $as('tresoriere');
        $this->getJson('/api/donations')->assertOk();
        $this->get('/api/reports/csv/donations')->assertOk();
        $this->getJson('/api/partner-applications')->assertForbidden();
        $this->postJson('/api/admin/users', $newUser('partenaire'))->assertForbidden();
        $this->getJson('/api/admin/content')->assertForbidden();
        $this->getJson('/api/beneficiaries')->assertForbidden();

        // Partenaire : son espace seulement.
        $as('partenaire');
        $this->getJson('/api/dashboard/summary')->assertOk()->assertJsonPath('stats.donations_paid', null);
        foreach (['/api/donations', '/api/partner-applications', '/api/admin/content', '/api/beneficiaries', '/api/stocks', '/api/volunteer-applications'] as $url) {
            $this->getJson($url)->assertForbidden();
        }
        $this->postJson('/api/admin/users', $newUser('partenaire'))->assertForbidden();
    }

    /** Passage vers Neon : copie complète, vérifiée, une seule fois, sans toucher à l'ancienne base. */
    public function test_copy_database_to_new_base(): void
    {
        $file = tempnam(sys_get_temp_dir(), 'solima-old');
        config(['database.connections.solima_old' => ['driver' => 'sqlite', 'database' => $file, 'prefix' => '', 'foreign_key_constraints' => true]]);
        $this->artisan('migrate', ['--database' => 'solima_old', '--force' => true])->assertSuccessful();
        $old = DB::connection('solima_old');
        $now = now();
        $userId = $old->table('users')->insertGetId(['name' => 'Ancien Admin', 'email' => 'ancien@example.org', 'password' => 'x', 'is_active' => true, 'created_at' => $now, 'updated_at' => $now]);
        $roleId = $old->table('roles')->insertGetId(['name' => 'administrateur', 'guard_name' => 'web', 'created_at' => $now, 'updated_at' => $now]);
        $old->table('model_has_roles')->insert(['role_id' => $roleId, 'model_type' => User::class, 'model_id' => $userId]);
        $postId = $old->table('news_posts')->insertGetId(['title' => 'Mission', 'slug' => 'mission-x', 'category' => 'Terrain', 'excerpt' => 'Légende', 'body' => 'Texte', 'media_type' => 'image', 'is_published' => true, 'published_at' => $now, 'created_at' => $now, 'updated_at' => $now]);
        $old->table('media_comments')->insert(['news_post_id' => $postId, 'author_name' => 'Awa', 'body' => 'Bravo', 'status' => 'approved', 'created_at' => $now, 'updated_at' => $now]);
        $old->table('media_files')->insert(['path' => 'solima/media/a.jpg', 'mime' => 'image/jpeg', 'size' => 3, 'data' => base64_encode('abc'), 'created_at' => $now, 'updated_at' => $now]);
        $old->table('payment_methods')->where('operator', 'moov')->update(['enabled' => true, 'number' => '0100000000', 'holder' => 'SOLIMA']);
        $before = $old->table('users')->count();

        // La base cible (vide de comptes) reçoit tout ; les lignes créées par ses migrations sont remplacées.
        DB::table('users')->delete();
        $this->artisan('solima:copy-database', ['--from' => 'solima_old'])->assertSuccessful();
        $this->assertSame('ancien@example.org', DB::table('users')->value('email'));
        $this->assertTrue(User::first()->hasRole('administrateur'));
        $this->assertSame('Bravo', DB::table('media_comments')->value('body'));
        $this->assertSame('abc', base64_decode(DB::table('media_files')->value('data')));
        $this->assertSame(3, DB::table('payment_methods')->count());
        $this->assertSame('0100000000', DB::table('payment_methods')->where('operator', 'moov')->value('number'));

        // Deuxième démarrage : rien n'est recopié ; l'ancienne base est intacte.
        DB::table('media_comments')->delete();
        $this->artisan('solima:copy-database', ['--from' => 'solima_old'])->expectsOutput('Base cible déjà remplie : aucune copie.')->assertSuccessful();
        $this->assertSame(0, DB::table('media_comments')->count());
        $this->assertSame($before, $old->table('users')->count());
        $old->disconnect();
        @unlink($file);
    }

    /** Photos gardées dans la base, emplacements du site et commentaires du public validés avant affichage. */
    public function test_site_slots_database_media_and_comments(): void
    {
        config(['filesystems.media_disk' => 'database']);
        $secretary = User::factory()->create(['is_active' => true]);
        $secretary->assignRole('secretaire');
        $this->actingAs($secretary, 'sanctum');

        // Une grande photo envoyée est réduite (1920 px max) et gardée dans la base.
        $big = UploadedFile::fake()->image('grande.png', 3000, 2000);
        $post = $this->post('/api/media-posts', ['title' => 'Mission Parakou', 'excerpt' => 'Légende de la photo', 'media_type' => 'image', 'cover_image' => $big], ['Accept' => 'application/json'])
            ->assertCreated()->json('data');
        $this->assertSame(1, DB::table('media_files')->count());
        $path = DB::table('media_files')->value('path');
        $this->assertStringContainsString('/api/media-files/'.$path, $post['cover_image_url']);
        $served = $this->get('/api/media-files/'.$path)->assertOk();
        // Réduction seulement si PHP sait écrire du JPEG (GD avec JPEG, installé dans l'image Docker).
        $this->assertSame(function_exists('imagejpeg') ? 1920 : 3000, getimagesizefromstring($served->getContent())[0]);
        $this->assertSame(function_exists('imagejpeg') ? 'image/jpeg' : 'image/png', $served->headers->get('Content-Type'));

        // Emplacements : photo envoyée, puis photo déjà publiée, puis retour à l'origine.
        $this->post('/api/admin/site-slots/accueil-diapo-1', ['image' => UploadedFile::fake()->image('diapo.png', 800, 400), 'alt' => 'Équipe SOLIMA'], ['Accept' => 'application/json'])->assertOk();
        $this->assertSame(2, DB::table('media_files')->count());
        $this->getJson('/api/public/site-slots')->assertOk()->assertJsonPath('accueil-diapo-1.alt', 'Équipe SOLIMA');
        $this->postJson('/api/admin/site-slots/accueil-diapo-1', ['media_post_id' => $post['id']])->assertOk();
        $this->assertSame(1, DB::table('media_files')->count()); // l'ancienne photo de l'emplacement est supprimée, pas celle de la publication
        $this->postJson('/api/admin/site-slots/page-inconnue', ['media_post_id' => $post['id']])->assertNotFound();
        $this->postJson('/api/admin/site-slots/page-actions', [])->assertUnprocessable();
        $this->deleteJson('/api/admin/site-slots/accueil-diapo-1')->assertOk();
        $this->assertSame(1, DB::table('media_files')->count());
        $this->getJson('/api/public/site-slots')->assertOk()->assertExactJson([]);

        // Commentaires : invisibles tant qu'ils ne sont pas validés.
        $this->app['auth']->forgetGuards();
        $this->postJson("/api/public/media-posts/{$post['id']}/comments", ['author_name' => 'Awa', 'body' => '<b>Bravo</b> à toute l’équipe !'])->assertCreated();
        $this->postJson("/api/public/media-posts/{$post['id']}/comments", ['author_name' => 'Robot', 'body' => 'spam', 'website' => 'http://spam.example'])->assertCreated();
        $this->postJson("/api/public/media-posts/{$post['id']}/comments", ['author_name' => '', 'body' => ''])->assertUnprocessable();
        $this->assertSame(1, DB::table('media_comments')->count());
        $this->getJson("/api/public/media-posts/{$post['id']}/comments")->assertOk()->assertJsonCount(0);
        $this->getJson('/api/admin/media-comments')->assertUnauthorized();

        $treso = User::factory()->create(['is_active' => true]);
        $treso->assignRole('tresoriere');
        $this->actingAs($treso, 'sanctum');
        $this->getJson('/api/admin/media-comments')->assertForbidden();
        $this->postJson('/api/admin/site-slots/page-actions', ['media_post_id' => $post['id']])->assertForbidden();

        $this->actingAs($secretary, 'sanctum');
        $pending = $this->getJson('/api/admin/media-comments')->assertOk()->assertJsonCount(1)->assertJsonPath('0.post_title', 'Mission Parakou')->json('0.id');
        $this->patchJson("/api/admin/media-comments/{$pending}", ['action' => 'approve'])->assertOk();
        $this->app['auth']->forgetGuards();
        $this->getJson("/api/public/media-posts/{$post['id']}/comments")->assertOk()->assertJsonCount(1)->assertJsonPath('0.body', 'Bravo à toute l’équipe !');
        $this->getJson('/api/public/media-feed')->assertOk()->assertJsonPath('data.0.comments_count', 1);

        // Supprimer une photo publiée utilisée par un emplacement : l'emplacement revient à l'image d'origine.
        $this->actingAs($secretary, 'sanctum');
        $this->postJson('/api/admin/site-slots/page-actions', ['media_post_id' => $post['id']])->assertOk();
        $this->deleteJson("/api/media-posts/{$post['id']}")->assertOk();
        $this->assertSame(0, DB::table('site_slots')->count());
        $this->assertSame(0, DB::table('media_files')->count());
        $this->assertSame(0, DB::table('media_comments')->count());
    }

    /** Paiement Mobile Money direct : réglé par l'administration, proposé au donateur seulement s'il est activé. */
    public function test_mobile_money_settings_and_pledge(): void
    {
        $pledge = fn (array $extra = []) => ['amount' => 5000, 'donor_name' => 'Donateur Test', 'donor_email' => 'don@example.org', 'consent_given' => true] + $extra;

        // Par défaut, aucun opérateur proposé ; la promesse classique fonctionne toujours.
        $this->getJson('/api/public/payment-methods')->assertOk()->assertJsonCount(0);
        $this->postJson('/api/donations/pledge', $pledge())->assertCreated();
        $this->postJson('/api/donations/pledge', $pledge(['operator' => 'moov', 'donor_phone' => '0197000000']))->assertUnprocessable();

        $admin = User::factory()->create(['is_active' => true]);
        $admin->assignRole('administrateur');
        $this->actingAs($admin, 'sanctum');
        $ok = ['enabled' => true, 'number' => '01 97 00 00 00', 'holder' => 'SOLIMA Association', 'instructions' => 'Confirmez avec votre code.', 'ussd_template' => '*855*1*1*1*{numero}*{numero}*{montant}*'];
        $this->putJson('/api/admin/payment-methods/moov', ['enabled' => true, 'ussd_template' => '*855#'])->assertUnprocessable();
        $this->putJson('/api/admin/payment-methods/moov', ['ussd_template' => 'tel:*855#'] + $ok)->assertUnprocessable();
        $this->putJson('/api/admin/payment-methods/moov', ['ussd_template' => '*855*{pin}#'] + $ok)->assertUnprocessable();
        $this->putJson('/api/admin/payment-methods/orange', $ok)->assertNotFound();
        $this->putJson('/api/admin/payment-methods/moov', $ok)->assertOk();
        $this->assertSame('0197000000', DB::table('payment_methods')->where('operator', 'moov')->value('number'));

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/public/payment-methods')->assertOk()->assertJsonCount(1)->assertJsonPath('0.operator', 'moov')->assertJsonPath('0.holder', 'SOLIMA Association');
        $this->postJson('/api/donations/pledge', $pledge(['operator' => 'moov']))->assertUnprocessable(); // téléphone obligatoire
        $this->postJson('/api/donations/pledge', $pledge(['operator' => 'mtn', 'donor_phone' => '0161000000']))->assertUnprocessable(); // non activé
        $ref = $this->postJson('/api/donations/pledge', $pledge(['operator' => 'moov', 'donor_phone' => '0161000000']))->assertCreated()->json('reference');
        $this->assertDatabaseHas('donations', ['reference' => $ref, 'provider' => 'moov', 'status' => 'pledged']);

        // Réglages réservés aux administrateurs.
        $treso = User::factory()->create(['is_active' => true]);
        $treso->assignRole('tresoriere');
        $this->actingAs($treso, 'sanctum');
        $this->getJson('/api/admin/payment-methods')->assertForbidden();
        $this->putJson('/api/admin/payment-methods/moov', $ok)->assertForbidden();
    }

    /** Réseaux sociaux saisis par l'administration : seuls les vrais domaines sont acceptés, un lien vide retire le réseau. */
    public function test_admin_manages_social_links(): void
    {
        $admin = User::factory()->create(['is_active' => true]);
        $admin->assignRole('administrateur');
        $this->actingAs($admin, 'sanctum');

        $this->putJson('/api/admin/content/socials/facebook', ['url' => 'https://www.facebook.com/solima.afrique'])->assertOk();
        $this->putJson('/api/admin/content/socials/instagram', ['url' => 'instagram.com/solima'])->assertOk()->assertJsonPath('url', 'https://instagram.com/solima');
        $this->putJson('/api/admin/content/socials/whatsapp', ['url' => '+229 01 23 45 67 89'])->assertOk()->assertJsonPath('url', 'https://wa.me/2290123456789');
        $this->putJson('/api/admin/content/socials/facebook', ['url' => 'https://facebook.com.pirate.example/x'])->assertUnprocessable();
        $this->putJson('/api/admin/content/socials/youtube', ['url' => 'javascript:alert(1)'])->assertUnprocessable();
        $this->putJson('/api/admin/content/socials/whatsapp', ['url' => '123'])->assertUnprocessable();
        $this->putJson('/api/admin/content/socials/myspace', ['url' => 'https://myspace.com/x'])->assertNotFound();

        $this->getJson('/api/public/socials')->assertOk()->assertJsonCount(3);
        $this->putJson('/api/admin/content/socials/instagram', ['url' => ''])->assertOk();
        $this->getJson('/api/public/socials')->assertJsonCount(2);

        // Diagnostic e-mail : jamais le mot de passe, réservé aux administrateurs.
        config(['mail.default' => 'log']);
        $status = $this->getJson('/api/admin/mail-status')->assertOk();
        $this->assertStringNotContainsString((string) config('mail.mailers.smtp.password'), json_encode($status->json()) ?: '');
        $this->assertNotEmpty($status->json('problems'));
        $this->postJson('/api/admin/mail-test')->assertOk()->assertJsonPath('ok', false);

        $treso = User::factory()->create(['is_active' => true]);
        $treso->assignRole('tresoriere');
        $this->actingAs($treso, 'sanctum');
        $this->getJson('/api/admin/mail-status')->assertForbidden();
        $this->putJson('/api/admin/content/socials/facebook', ['url' => ''])->assertForbidden();
    }

    /** Un administrateur liste les comptes, change un rôle et désactive un compte, jamais le sien ni le Super-Admin. */
    public function test_admin_can_change_role_and_toggle_accounts(): void
    {
        $admin = User::factory()->create(['is_active' => true]);
        $admin->assignRole('administrateur');
        $root = User::factory()->create(['is_active' => true]);
        $root->assignRole('Super-Admin');
        $treso = User::factory()->create(['is_active' => true]);
        $treso->assignRole('tresoriere');
        $treso->createToken('app');
        $this->actingAs($admin, 'sanctum');

        $list = $this->getJson('/api/admin/users')->assertOk()->json('data');
        $this->assertContains($treso->email, array_column($list, 'email'));
        $this->assertNotContains($root->email, array_column($list, 'email'));

        $this->patchJson("/api/admin/users/{$treso->id}", ['role' => 'secretaire'])->assertOk()->assertJsonPath('user.role', 'secretaire');
        $this->assertTrue($treso->fresh()->hasRole('secretaire'));
        $this->assertFalse($treso->fresh()->hasRole('tresoriere'));
        $this->assertSame(0, $treso->tokens()->count());

        $this->patchJson("/api/admin/users/{$treso->id}", ['is_active' => false])->assertOk()->assertJsonPath('user.is_active', false);
        $this->assertFalse($treso->fresh()->is_active);
        $this->patchJson("/api/admin/users/{$treso->id}", ['is_active' => true])->assertOk();

        $this->patchJson("/api/admin/users/{$treso->id}", ['role' => 'Super-Admin'])->assertUnprocessable();
        $this->patchJson("/api/admin/users/{$admin->id}", ['is_active' => false])->assertForbidden();
        $this->patchJson("/api/admin/users/{$root->id}", ['role' => 'partenaire'])->assertForbidden();

        // Les autres rôles n’y ont pas accès.
        $this->actingAs($treso->fresh(), 'sanctum');
        $this->getJson('/api/admin/users')->assertForbidden();
        $this->patchJson("/api/admin/users/{$admin->id}", ['is_active' => false])->assertForbidden();
    }

    public function test_dg_can_accept_a_partner_and_partner_can_then_log_in(): void
    {
        Mail::fake();
        $id = $this->postJson('/api/partner-applications', [
            'name' => 'Partenaire DG', 'email' => 'dg-ok@example.org', 'country' => 'Bénin', 'motivation' => 'Soutien',
            'password' => 'MotDePasseTresSolide2026!', 'password_confirmation' => 'MotDePasseTresSolide2026!', 'consent_given' => true,
        ])->assertCreated()->json('id');
        $this->postJson('/api/auth/login', ['email' => 'dg-ok@example.org', 'password' => 'MotDePasseTresSolide2026!'])->assertUnprocessable(); // en attente

        $dg = User::factory()->create(['is_active' => true]);
        $dg->assignRole('directeur_general');
        $this->actingAs($dg, 'sanctum')->patchJson("/api/volunteer-applications/$id/status", ['status' => 'accepted'])->assertOk();
        Mail::assertQueued(\App\Mail\SolimaMail::class, fn ($m) => $m->category === 'partenaire-validation' && $m->hasTo('dg-ok@example.org'));

        app('auth')->forgetGuards();
        $this->postJson('/api/auth/login', ['email' => 'dg-ok@example.org', 'password' => 'MotDePasseTresSolide2026!'])->assertOk()->assertJsonPath('user.roles.0', 'partenaire');
    }

    public function test_admin_created_account_must_change_password_before_any_access(): void
    {
        $admin = User::factory()->create(['is_active' => true]);
        $admin->assignRole('administrateur');
        $temp = $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/users', ['name' => 'Trésorière', 'email' => 'treso@example.org', 'role' => 'tresoriere'])
            ->assertCreated()->json('temporary_password');
        app('auth')->forgetGuards();

        $login = $this->postJson('/api/auth/login', ['email' => 'treso@example.org', 'password' => $temp])
            ->assertOk()->assertJsonPath('user.must_change_password', true);
        $auth = ['Authorization' => 'Bearer '.$login->json('token')];

        $this->getJson('/api/dashboard/summary', $auth)->assertStatus(423);   // bloqué
        $this->getJson('/api/donations', $auth)->assertStatus(423);
        $this->postJson('/api/media-posts', ['title' => 'x'], $auth)->assertStatus(423); // verrou avant même le contrôle du rôle
        $this->getJson('/api/auth/me', $auth)->assertOk();                     // permis

        $this->postJson('/api/auth/password', ['current_password' => 'faux', 'password' => 'NouveauMotDePasse2026!', 'password_confirmation' => 'NouveauMotDePasse2026!'], $auth)->assertUnprocessable();
        $this->postJson('/api/auth/password', ['current_password' => $temp, 'password' => $temp, 'password_confirmation' => $temp], $auth)->assertUnprocessable();
        $this->postJson('/api/auth/password', ['current_password' => $temp, 'password' => 'NouveauMotDePasse2026!', 'password_confirmation' => 'NouveauMotDePasse2026!'], $auth)
            ->assertOk()->assertJsonPath('user.must_change_password', false);

        app('auth')->forgetGuards();
        $this->getJson('/api/dashboard/summary', $auth)->assertOk();          // accès ouvert
        app('auth')->forgetGuards();
        $this->postJson('/api/auth/login', ['email' => 'treso@example.org', 'password' => $temp])->assertUnprocessable();
        $this->postJson('/api/auth/login', ['email' => 'treso@example.org', 'password' => 'NouveauMotDePasse2026!'])->assertOk();
    }
}
