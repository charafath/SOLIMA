<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Mail\SolimaMails;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class NewsPost extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'slug',
        'category',
        'location',
        'excerpt',
        'body',
        // Colonne existante de la table : contient soit une URL absolue, soit un chemin sur le disque média.
        'cover_image_url',
        'media_type',
        'video_url',
        'gallery_urls',
        'is_published',
        'published_at',
    ];

    protected $casts = [
        'gallery_urls' => 'array',
        'is_published' => 'boolean',
        'published_at' => 'datetime',
        'newsletter_sent_at' => 'datetime',
    ];

    /** Dès qu'une actualité est publiée (création ou republication), elle part une seule fois aux abonnés confirmés. */
    protected static function booted(): void
    {
        static::saved(function (NewsPost $post) {
            if (! $post->is_published || $post->newsletter_sent_at) {
                return;
            }
            $post->newsletter_sent_at = now();
            $post->saveQuietly();
            NewsletterSubscriber::active()->chunkById(200, function ($subscribers) use ($post) {
                foreach ($subscribers as $subscriber) {
                    Mail::to($subscriber->email)->queue(SolimaMails::newsPublished($post, $subscriber));
                }
            });
        });
    }

    /** Commentaires du public (affichés après validation). */
    public function comments(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(MediaComment::class);
    }

    public function scopePublished(Builder $query): Builder
    {
        return $query->where('is_published', true);
    }

    /** Transforme un chemin stocké (ou une URL absolue) en URL publique exploitable par le frontend. */
    public static function resolveMediaUrl(?string $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (Str::startsWith($value, ['http://', 'https://'])) {
            return $value;
        }

        $url = Storage::disk(config('filesystems.media_disk', 'public'))->url(ltrim($value, '/'));

        // Le frontend vit sur un autre domaine : toujours renvoyer une URL absolue.
        return Str::startsWith($url, ['http://', 'https://'])
            ? $url
            : rtrim((string) config('app.url'), '/').'/'.ltrim($url, '/');
    }

    protected function coverImageUrl(): Attribute
    {
        return Attribute::get(fn (?string $value) => self::resolveMediaUrl($value));
    }

    /** Cover + galerie, URLs résolues, sans doublon. */
    protected function galleryUrlsResolved(): Attribute
    {
        return Attribute::get(function () {
            $urls = [];
            if ($this->cover_image_url) {
                $urls[] = $this->cover_image_url;
            }
            foreach ((array) $this->gallery_urls as $item) {
                if (is_string($item) && ($url = self::resolveMediaUrl($item))) {
                    $urls[] = $url;
                }
            }

            return array_values(array_unique($urls));
        });
    }

    /** Représentation publique unique, partagée par le fil et la publication. */
    public function toMediaArray(): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'category' => $this->category,
            'location' => $this->location,
            'excerpt' => Str::limit((string) $this->excerpt, 150),
            'media_type' => $this->media_type ?? 'image',
            'cover_image_url' => $this->cover_image_url,
            'video_url' => $this->video_url,
            'gallery_urls' => $this->gallery_urls_resolved,
            'published_at' => $this->published_at?->toIso8601String(),
            'comments_count' => (int) ($this->getAttributes()['comments_count'] ?? 0),
        ];
    }
}
