<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;
use League\Flysystem\Config;
use League\Flysystem\FileAttributes;
use League\Flysystem\FilesystemAdapter;
use League\Flysystem\UnableToReadFile;

/**
 * Disque « database » : les photos publiées sont gardées dans la base (table media_files),
 * car le disque du serveur Render gratuit est effacé à chaque redéploiement.
 * Les images trop grandes sont réduites (1920 px, JPEG) pour ménager la base.
 */
class DatabaseMediaAdapter implements FilesystemAdapter
{
    private const MAX_SIDE = 1920;

    public function fileExists(string $path): bool
    {
        return DB::table('media_files')->where('path', $path)->exists();
    }

    public function directoryExists(string $path): bool
    {
        return true;
    }

    public function write(string $path, string $contents, Config $config): void
    {
        [$contents, $mime] = self::shrink($contents);
        DB::table('media_files')->updateOrInsert(['path' => $path], [
            'mime' => $mime,
            'size' => strlen($contents),
            // base64 : stockage texte identique sur SQLite et PostgreSQL (pas de souci d'octets binaires).
            'data' => base64_encode($contents),
            'updated_at' => now(),
            'created_at' => now(),
        ]);
    }

    public function writeStream(string $path, $contents, Config $config): void
    {
        $this->write($path, (string) stream_get_contents($contents), $config);
    }

    public function read(string $path): string
    {
        $data = DB::table('media_files')->where('path', $path)->value('data');
        if ($data === null) {
            throw UnableToReadFile::fromLocation($path);
        }

        return base64_decode($data);
    }

    public function readStream(string $path)
    {
        $stream = fopen('php://temp', 'w+b');
        fwrite($stream, $this->read($path));
        rewind($stream);

        return $stream;
    }

    public function delete(string $path): void
    {
        DB::table('media_files')->where('path', $path)->delete();
    }

    public function deleteDirectory(string $path): void
    {
        DB::table('media_files')->where('path', 'like', rtrim($path, '/').'/%')->delete();
    }

    public function createDirectory(string $path, Config $config): void {}

    public function setVisibility(string $path, string $visibility): void {}

    public function visibility(string $path): FileAttributes
    {
        return new FileAttributes($path, null, 'public');
    }

    public function mimeType(string $path): FileAttributes
    {
        return new FileAttributes($path, null, null, null, DB::table('media_files')->where('path', $path)->value('mime'));
    }

    public function lastModified(string $path): FileAttributes
    {
        $at = DB::table('media_files')->where('path', $path)->value('updated_at');

        return new FileAttributes($path, null, null, $at ? strtotime($at) : null);
    }

    public function fileSize(string $path): FileAttributes
    {
        return new FileAttributes($path, DB::table('media_files')->where('path', $path)->value('size'));
    }

    public function listContents(string $path, bool $deep): iterable
    {
        foreach (DB::table('media_files')->where('path', 'like', rtrim($path, '/').'/%')->pluck('path') as $file) {
            yield new FileAttributes($file);
        }
    }

    public function move(string $source, string $destination, Config $config): void
    {
        DB::table('media_files')->where('path', $source)->update(['path' => $destination]);
    }

    public function copy(string $source, string $destination, Config $config): void
    {
        $this->write($destination, $this->read($source), $config);
    }

    /** URL publique servie par l'API (route /api/media-files/{path}). */
    public function getUrl(string $path): string
    {
        return rtrim((string) config('app.url'), '/').'/api/media-files/'.ltrim($path, '/');
    }

    /** Réduit une photo trop grande ; sans l'extension GD, l'image est gardée telle quelle. */
    public static function shrink(string $contents): array
    {
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($contents) ?: 'application/octet-stream';
        if (! function_exists('imagejpeg') || ! in_array($mime, ['image/jpeg', 'image/png', 'image/webp'], true)) {
            return [$contents, $mime];
        }
        $size = @getimagesizefromstring($contents);
        if (! $size || (max($size[0], $size[1]) <= self::MAX_SIDE && strlen($contents) <= 600_000)) {
            return [$contents, $mime];
        }
        $src = @imagecreatefromstring($contents);
        if (! $src) {
            return [$contents, $mime];
        }
        $ratio = min(1, self::MAX_SIDE / max($size[0], $size[1]));
        $img = imagescale($src, max(1, (int) round($size[0] * $ratio)), max(1, (int) round($size[1] * $ratio)));
        // Fond blanc pour les PNG transparents convertis en JPEG.
        $canvas = imagecreatetruecolor(imagesx($img), imagesy($img));
        imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
        imagecopy($canvas, $img, 0, 0, 0, 0, imagesx($img), imagesy($img));
        ob_start();
        imagejpeg($canvas, null, 82);
        $out = (string) ob_get_clean();

        return strlen($out) < strlen($contents) ? [$out, 'image/jpeg'] : [$contents, $mime];
    }
}
