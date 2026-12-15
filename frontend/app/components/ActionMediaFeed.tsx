"use client";

import React, { useState } from "react";
import type { ActionMediaItem } from "../types/media";

interface ActionMediaFeedProps {
  items: ActionMediaItem[];
}

function getYouTubeEmbedUrl(url?: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      const id = parsed.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
      const parts = parsed.pathname.split("/").filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === "embed" || p === "shorts");
      if (embedIdx !== -1 && parts[embedIdx + 1]) {
        return `https://www.youtube.com/embed/${parts[embedIdx + 1]}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export default function ActionMediaFeed({ items }: ActionMediaFeedProps) {
  const [filter, setFilter] = useState<"all" | "image" | "gallery" | "video">("all");
  const [selectedGallery, setSelectedGallery] = useState<ActionMediaItem | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | number | null>(null);

  const visibleItems =
    filter === "all" ? items : items.filter((item) => item.media_type === filter);

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl">
            Photos, galeries & vidéos <span className="text-[#c81e1e]">du terrain</span>
          </h2>
          <p className="text-xs text-slate-600 sm:text-sm">
            Actions concrètes menées au Bénin avec nos équipes et partenaires.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          {(
            [
              { key: "all", label: "Tout" },
              { key: "image", label: "Photos" },
              { key: "gallery", label: "Galeries" },
              { key: "video", label: "Vidéos" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-full px-3.5 py-1.5 transition ${
                filter === tab.key
                  ? "bg-[#c81e1e] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {visibleItems.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          Aucun média disponible pour ce filtre pour le moment.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {visibleItems.map((item) => {
            const embedUrl = getYouTubeEmbedUrl(item.video_url);
            const isVideoOpen = activeVideoId === item.id;
            const galleryList =
              item.gallery_urls && item.gallery_urls.length > 0
                ? item.gallery_urls
                : item.cover_image_url
                ? [item.cover_image_url]
                : [];

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/40 shadow-2xs"
              >
                <div>
                  <div className="relative h-48 w-full overflow-hidden bg-slate-900">
                    {item.media_type === "video" && isVideoOpen && embedUrl ? (
                      <iframe
                        src={embedUrl}
                        title={item.title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (
                      <img
                        src={item.cover_image_url || ""}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    )}

                    <span className="absolute left-3 top-3 rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                      {item.media_type === "gallery"
                        ? `Galerie (${galleryList.length})`
                        : item.media_type === "video"
                        ? "Vidéo"
                        : "Photo"}
                    </span>
                  </div>

                  <div className="p-4">
                    <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                    {item.excerpt && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">{item.excerpt}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-slate-200/80 bg-white px-4 py-3 text-xs font-semibold">
                  {item.media_type === "gallery" ? (
                    <button
                      type="button"
                      onClick={() => setSelectedGallery(item)}
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-800"
                    >
                      Voir la galerie
                    </button>
                  ) : item.media_type === "video" && item.video_url ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveVideoId((prev) => (prev === item.id ? null : item.id))
                      }
                      className="rounded-lg bg-[#c81e1e] px-3 py-1.5 text-white hover:bg-[#a81616]"
                    >
                      {isVideoOpen ? "Fermer la vidéo" : "Lire la vidéo"}
                    </button>
                  ) : (
                    <span className="text-slate-500">Reportage photo</span>
                  )}

                  {item.location && <span className="text-slate-500">{item.location}</span>}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {selectedGallery && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">{selectedGallery.title}</h3>
              <button
                type="button"
                onClick={() => setSelectedGallery(null)}
                className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                Fermer ✕
              </button>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {(selectedGallery.gallery_urls && selectedGallery.gallery_urls.length > 0
                ? selectedGallery.gallery_urls
                : selectedGallery.cover_image_url
                ? [selectedGallery.cover_image_url]
                : []
              ).map((photoUrl, idx) => (
                <img
                  key={`${photoUrl}-${idx}`}
                  src={photoUrl}
                  alt={`${selectedGallery.title} ${idx + 1}`}
                  className="h-56 w-full rounded-xl object-cover"
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
