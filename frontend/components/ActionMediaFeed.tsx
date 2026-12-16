"use client";

/* eslint-disable @next/next/no-img-element -- les visuels viennent du disque média (S3/R2), domaine variable : <img> volontaire */
import React, { useEffect, useState } from "react";
import type { ActionMediaItem } from "../types/media";
import { getEmbedVideoUrl } from "@/lib/video";
import MediaComments from "./MediaComments";

interface ActionMediaFeedProps {
  items: ActionMediaItem[];
  /** Nombre maximum de cartes affichées (ex. 6 sur l'accueil). */
  limit?: number;
  /** Masquer les filtres Tout / Photos / Galeries / Vidéos (version compacte). */
  showFilters?: boolean;
  title?: string;
  subtitle?: string;
  /** Texte affiché quand il n'y a encore rien de publié. */
  emptyMessage?: string;
  /** Si fourni, affiche un bouton « Supprimer » sur chaque carte (réservé à la coordination). */
  onDelete?: (item: ActionMediaItem) => void;
  /** Emplacements réservés : la grille garde cette taille, les cases sans publication restent blanches (aucun texte). */
  slots?: number;
}

export default function ActionMediaFeed({
  items,
  limit,
  showFilters = true,
  title = "Actions en images & vidéos",
  subtitle = "Aperçu visuel rapide du terrain",
  emptyMessage = "Aucune photo ou vidéo publiée dans cette catégorie pour le moment.",
  onDelete,
  slots,
}: ActionMediaFeedProps) {
  const [filter, setFilter] = useState<"all" | "image" | "gallery" | "video">("all");
  const [activeGallery, setActiveGallery] = useState<ActionMediaItem | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  const [commentsFor, setCommentsFor] = useState<ActionMediaItem | null>(null);

  const filtered = (filter === "all" ? items : items.filter((item) => item.media_type === filter)).slice(
    0,
    limit ?? items.length,
  );

  useEffect(() => {
    if (!activeGallery) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveGallery(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeGallery]);

  const openLightbox = (item: ActionMediaItem, startIdx = 0) => {
    setActiveGallery(item);
    setActivePhotoIndex(startIdx);
  };

  return (
    <section className="space-y-5" aria-label="Photos et vidéos des actions SOLIMA">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>

        {showFilters && <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "Tout"],
              ["image", "Photos"],
              ["gallery", "Galeries"],
              ["video", "Vidéos"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-10 rounded-full px-4 py-2 text-sm font-semibold transition active:scale-95 ${
                filter === key
                  ? "bg-solima-ink text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>}
      </div>

      {filtered.length === 0 && !slots ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          {emptyMessage}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const photos =
              item.gallery_urls && item.gallery_urls.length > 0
                ? item.gallery_urls
                : item.cover_image_url
                ? [item.cover_image_url]
                : [];
            const embedUrl = getEmbedVideoUrl(item.video_url);
            const isDirectVideo =
              Boolean(item.video_url) &&
              !embedUrl &&
              /\.(mp4|webm|ogg)(\?.*)?$/i.test(item.video_url || "");

            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="relative aspect-video w-full bg-slate-900">
                  {item.media_type === "video" && embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={item.title}
                      loading="lazy"
                      referrerPolicy="strict-origin-when-cross-origin"
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : item.media_type === "video" && isDirectVideo && item.video_url ? (
                    <video
                      src={item.video_url}
                      controls
                      preload="metadata"
                      poster={photos[0]}
                      className="h-full w-full object-cover"
                    />
                  ) : photos[0] ? (
                    <button
                      type="button"
                      onClick={() => openLightbox(item, 0)}
                      className="group relative h-full w-full block text-left"
                    >
                      <img
                        src={photos[0]}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      {photos.length > 1 && (
                        <span className="absolute bottom-2.5 right-2.5 rounded-full bg-black/75 px-2.5 py-1 text-xs font-medium text-white">
                          +{photos.length - 1} photos
                        </span>
                      )}
                    </button>
                  ) : item.media_type === "video" && item.video_url ? (
                    <a
                      href={item.video_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex h-full items-center justify-center text-sm font-semibold text-white underline"
                    >
                      ▶ Voir la vidéo
                    </a>
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-slate-400">
                      Visuel non disponible
                    </div>
                  )}
                </div>

                <div className="min-h-[7.5rem] flex-1 p-4">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                      {item.media_type === "video"
                        ? "Vidéo"
                        : item.media_type === "gallery"
                        ? "Galerie"
                        : "Photo"}
                    </span>
                    {item.video_url && item.media_type === "video" && (
                      <a
                        href={item.video_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-emerald-700 underline"
                      >
                        Ouvrir lien
                      </a>
                    )}
                  </div>

                  <h3 className="line-clamp-1 text-base font-bold text-slate-900">
                    {item.title}
                  </h3>

                  {item.excerpt && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                      {item.excerpt}
                    </p>
                  )}

                  {!onDelete && (
                    <button type="button" data-open-comments onClick={() => setCommentsFor(item)}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-solima-red hover:underline">
                      💬 {item.comments_count ? `Commentaires (${item.comments_count})` : "Commenter"}
                    </button>
                  )}

                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      className="mt-3 rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Supprimer
                    </button>
                  )}

                  {photos.length > 1 && (
                    <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
                      {photos.slice(0, 4).map((url, idx) => (
                        <button
                          key={`${url}-${idx}`}
                          type="button"
                          onClick={() => openLightbox(item, idx)}
                          className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200"
                        >
                          <img
                            src={url}
                            alt={`${item.title} ${idx + 1}`}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
          {Array.from({ length: Math.max(0, (slots ?? 0) - filtered.length) }, (_, i) => (
            <div key={`slot-${i}`} aria-hidden="true" className="flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white">
              <div className="aspect-video w-full" />
              <div className="min-h-[7.5rem] flex-1" />
            </div>
          ))}
        </div>
      )}

      {commentsFor && <MediaComments item={commentsFor} onClose={() => setCommentsFor(null)} />}

      {activeGallery && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveGallery(null);
          }}
        >
          <div className="w-full max-w-3xl rounded-2xl bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {activeGallery.title}
              </h3>
              <button
                type="button"
                onClick={() => setActiveGallery(null)}
                className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                Fermer
              </button>
            </div>

            {(() => {
              const gallery =
                activeGallery.gallery_urls && activeGallery.gallery_urls.length > 0
                  ? activeGallery.gallery_urls
                  : activeGallery.cover_image_url
                  ? [activeGallery.cover_image_url]
                  : [];
              const currentUrl = gallery[activePhotoIndex] || gallery[0];

              return (
                <>
                  {currentUrl && (
                    <img
                      src={currentUrl}
                      alt={activeGallery.title}
                      className="max-h-[65vh] w-full rounded-xl object-contain bg-slate-950"
                    />
                  )}
                  {gallery.length > 1 && (
                    <div className="mt-3 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() =>
                          setActivePhotoIndex((prev) =>
                            prev === 0 ? gallery.length - 1 : prev - 1
                          )
                        }
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        Précédente
                      </button>
                      <span className="text-xs text-slate-500">
                        {activePhotoIndex + 1} / {gallery.length}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setActivePhotoIndex((prev) =>
                            prev === gallery.length - 1 ? 0 : prev + 1
                          )
                        }
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        Suivante
                      </button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
}
