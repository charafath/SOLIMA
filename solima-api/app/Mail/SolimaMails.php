<?php

namespace App\Mail;

use App\Models\NewsletterSubscriber;
use App\Models\NewsPost;
use App\Models\User;
use App\Models\VolunteerApplication;
use Illuminate\Support\Str;

/** Modèles d'e-mails SOLIMA : tous les textes envoyés sont ici, au même endroit. */
class SolimaMails
{
    private static function site(string $path = ''): string
    {
        return config('services.solima.frontend_url').$path;
    }

    /** Destinataires des notifications internes : SOLIMA_ADMIN_NOTIFY_EMAIL, sinon les administrateurs et le DG actifs. */
    public static function adminRecipients(): array
    {
        if ($fixed = config('services.solima.admin_email')) {
            return [$fixed];
        }

        // whereHas plutôt que role() : un rôle absent de la base ne doit jamais faire échouer une candidature.
        return User::whereHas('roles', fn ($q) => $q->whereIn('name', ['administrateur', 'directeur_general']))
            ->where('is_active', true)->pluck('email')->all();
    }

    public static function newsletterConfirm(NewsletterSubscriber $s): SolimaMail
    {
        return new SolimaMail(
            subjectLine: 'Confirmez votre inscription aux actualités SOLIMA',
            heading: 'Plus qu’un clic pour suivre nos actions',
            lines: [
                'Merci de votre intérêt pour SOLIMA. Confirmez votre adresse pour recevoir nos actualités du terrain au Bénin : missions, soins, rééducation et inclusion.',
                'Si vous n’êtes pas à l’origine de cette demande, ignorez simplement cet e-mail : vous ne recevrez rien.',
            ],
            actionLabel: 'Confirmer mon inscription',
            actionUrl: self::site('/newsletter?action=confirm&token='.$s->token),
            footerNote: 'Vos données servent uniquement à l’envoi des actualités SOLIMA et ne sont jamais revendues.',
            category: 'newsletter-confirmation',
        );
    }

    public static function newsPublished(NewsPost $post, NewsletterSubscriber $s): SolimaMail
    {
        $location = $post->location ? ' · '.$post->location : '';

        return new SolimaMail(
            subjectLine: 'SOLIMA — '.Str::limit($post->title, 90),
            heading: $post->title,
            lines: array_values(array_filter([
                ($post->category ?: 'Actualité').$location,
                $post->excerpt,
            ])),
            actionLabel: 'Lire l’actualité',
            actionUrl: self::site('/#actualites'),
            unsubscribeUrl: self::site('/newsletter?action=unsubscribe&token='.$s->token),
            // Sans photo réelle : image permanente du site, comme sur la page d'accueil.
            imageUrl: $post->cover_image_url ?: self::site('/images/action-soins.jpg'),
            oneClickUnsubscribeUrl: url('/api/public/newsletter/unsubscribe?token='.$s->token),
            category: 'newsletter',
        );
    }

    public static function partnerReceived(VolunteerApplication $a): SolimaMail
    {
        return new SolimaMail(
            subjectLine: 'SOLIMA — Votre demande de partenariat est bien reçue',
            heading: 'Merci '.$a->full_name.' !',
            lines: [
                'Nous avons bien reçu votre demande de partenariat avec SOLIMA.',
                'Elle est en attente de validation par notre équipe. Votre accès à l’espace partenaire sera activé après examen ; vous serez prévenu(e) par e-mail.',
            ],
            footerNote: 'Conformément au RGPD, vous pouvez demander la suppression de votre dossier à tout moment.',
            category: 'partenaire-reception',
        );
    }

    public static function partnerAdminAlert(VolunteerApplication $a): SolimaMail
    {
        return new SolimaMail(
            subjectLine: 'SOLIMA [Admin] — Nouvelle demande de partenariat : '.$a->full_name,
            heading: 'Nouvelle demande de partenariat',
            lines: array_values(array_filter([
                $a->full_name.' ('.$a->email.')'.($a->country ? ' — '.$a->country : ''),
                Str::limit((string) $a->motivation, 400),
                'La demande attend votre décision dans le tableau de bord.',
            ])),
            actionLabel: 'Examiner la demande',
            actionUrl: self::site('/dashboard/admin#partenaires'),
            category: 'admin-partenaire',
        );
    }

    public static function partnerAccepted(VolunteerApplication $a): SolimaMail
    {
        return new SolimaMail(
            subjectLine: 'SOLIMA — Votre partenariat est validé',
            heading: 'Bienvenue parmi les partenaires de SOLIMA',
            lines: [
                'Bonjour '.$a->full_name.', votre demande de partenariat a été acceptée.',
                'Votre espace partenaire est désormais actif : connectez-vous avec l’adresse e-mail et le mot de passe choisis lors de votre demande.',
            ],
            actionLabel: 'Accéder à mon espace',
            actionUrl: self::site('/login'),
            category: 'partenaire-validation',
        );
    }

    public static function partnerRejected(VolunteerApplication $a): SolimaMail
    {
        return new SolimaMail(
            subjectLine: 'SOLIMA — Réponse à votre demande de partenariat',
            heading: 'Merci pour votre intérêt',
            lines: [
                'Bonjour '.$a->full_name.', après examen, nous ne sommes pas en mesure de donner suite à votre demande de partenariat pour le moment.',
                'Vous pouvez toujours soutenir nos actions par un don ou nous écrire pour en discuter.',
            ],
            actionLabel: 'Nous contacter',
            actionUrl: self::site('/contact'),
            category: 'partenaire-refus',
        );
    }
}
