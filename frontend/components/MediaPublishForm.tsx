"use client";

import React, { useState } from "react";
import { ApiError, apiFetch, errorMessage, refreshPublicSite } from "@/lib/api";
import type { ActionMediaItem, MediaKind } from "../types/media";

interface MediaPublishFormProps {
  /** Appelé avec la publication créée (pour l'afficher tout de suite dans le fil). */
  onCreated?: (item: ActionMediaItem) => void;
}

const MAX_GALLERY = 8;

/**
 * Publication d'une photo, d'une galerie ou d'une vidéo (lien) avec légende courte.
 * Passe par apiFetch : jeton Bearer ajouté automatiquement, 401 → session effacée + redirection /login par la page,
 * 403 → message de rôle, 422 → message du champ en erreur.
 */
export default function MediaPublishForm({ onCreated }: MediaPublishFormProps) {
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [location, setLocation] = useState("");
  const [mediaType, setMediaType] = useState<MediaKind>("gallery");
  const [videoUrl, setVideoUrl] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [fileKey, setFileKey] = useState(0); // remet à zéro les <input type="file"> après envoi

  function validateLocally(): string | null {
    if (mediaType === "video" && !videoUrl.trim()) return "Ajoutez un lien YouTube, Vimeo ou .mp4.";
    if (mediaType === "image" && !coverFile) return "Ajoutez la photo à publier.";
    if (mediaType === "gallery" && galleryFiles.length === 0 && !coverFile) return "Ajoutez au moins une photo à la galerie.";
    if (galleryFiles.length > MAX_GALLERY) return `Maximum ${MAX_GALLERY} photos par galerie.`;
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrorText(null);
    setFieldErrors({});

    const localError = validateLocally();
    if (localError) {
      setErrorText(localError);
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("media_type", mediaType);
      if (excerpt.trim()) formData.append("excerpt", excerpt.trim());
      if (location.trim()) formData.append("location", location.trim());
      if (mediaType === "video" && videoUrl.trim()) formData.append("video_url", videoUrl.trim());
      if (mediaType !== "video") {
        // Galerie sans photo principale : la première photo de la galerie sert de couverture côté serveur.
        if (coverFile) formData.append("cover_image", coverFile);
        if (mediaType === "gallery") galleryFiles.forEach((file) => formData.append("gallery_files[]", file));
      }

      const payload = await apiFetch<{ message: string; data: ActionMediaItem }>("/media-posts", {
        method: "POST",
        body: formData,
      });

      setStatusMessage("Publication ajoutée avec succès.");
      void refreshPublicSite();
      setTitle("");
      setExcerpt("");
      setLocation("");
      setVideoUrl("");
      setCoverFile(null);
      setGalleryFiles([]);
      setFileKey((k) => k + 1);
      if (payload?.data) onCreated?.(payload.data);
    } catch (err) {
      if (err instanceof ApiError && err.errors) setFieldErrors(err.errors);
      setErrorText(errorMessage(err, "Impossible d'envoyer la publication."));
    } finally {
      setSubmitting(false);
    }
  };

  const fieldError = (name: string) => fieldErrors[name]?.[0];
  const inputClass = "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900";

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-slate-900">Publier photo, galerie ou vidéo</h3>
        <span className="text-xs text-slate-500">Texte court recommandé</span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="media-title" className="mb-1 block text-xs font-semibold text-slate-700">
            Titre de l&apos;action *
          </label>
          <input
            id="media-title"
            type="text"
            required
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex. Distribution fauteuils - Parakou"
            className={inputClass}
          />
          {fieldError("title") && <p className="mt-1 text-xs text-rose-700">{fieldError("title")}</p>}
        </div>

        <div>
          <label htmlFor="media-type" className="mb-1 block text-xs font-semibold text-slate-700">
            Format visuel
          </label>
          <select
            id="media-type"
            value={mediaType}
            onChange={(e) => setMediaType(e.target.value as MediaKind)}
            className={inputClass}
          >
            <option value="image">Photo unique</option>
            <option value="gallery">Galerie photos</option>
            <option value="video">Vidéo (lien YouTube / Vimeo / MP4)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="media-excerpt" className="mb-1 block text-xs font-semibold text-slate-700">
            Légende courte (max 280 caractères)
          </label>
          <input
            id="media-excerpt"
            type="text"
            maxLength={280}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="1 ou 2 phrases maximum..."
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="media-location" className="mb-1 block text-xs font-semibold text-slate-700">
            Lieu
          </label>
          <input
            id="media-location"
            type="text"
            maxLength={120}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Ex. Parakou, Bénin"
            className={inputClass}
          />
        </div>
      </div>

      {mediaType !== "video" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="media-cover" className="mb-1 block text-xs font-semibold text-slate-700">
              {mediaType === "image" ? "Photo *" : "Photo principale"}
            </label>
            <input
              key={`cover-${fileKey}`}
              id="media-cover"
              type="file"
              accept="image/*"
              onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-600"
            />
            {fieldError("cover_image") && <p className="mt-1 text-xs text-rose-700">{fieldError("cover_image")}</p>}
          </div>

          {mediaType === "gallery" && (
            <div>
              <label htmlFor="media-gallery" className="mb-1 block text-xs font-semibold text-slate-700">
                Photos de la galerie (max {MAX_GALLERY})
              </label>
              <input
                key={`gallery-${fileKey}`}
                id="media-gallery"
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setGalleryFiles(Array.from(e.target.files ?? []))}
                className="w-full text-xs text-slate-600"
              />
              {(fieldError("gallery_files") || fieldError("gallery_files.0")) && (
                <p className="mt-1 text-xs text-rose-700">{fieldError("gallery_files") ?? fieldError("gallery_files.0")}</p>
              )}
            </div>
          )}
        </div>
      )}

      {mediaType === "video" && (
        <div>
          <label htmlFor="media-video" className="mb-1 block text-xs font-semibold text-slate-700">
            Lien vidéo (YouTube, Vimeo ou .mp4) *
          </label>
          <input
            id="media-video"
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className={inputClass}
          />
          {fieldError("video_url") && <p className="mt-1 text-xs text-rose-700">{fieldError("video_url")}</p>}
        </div>
      )}

      {statusMessage && (
        <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
          {statusMessage}
        </p>
      )}
      {errorText && (
        <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {errorText}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
      >
        {submitting ? "Publication en cours..." : "Publier sur SOLIMA"}
      </button>
    </form>
  );
}
