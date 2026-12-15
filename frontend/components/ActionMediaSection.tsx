import Link from "next/link";
import ActionMediaFeed from "./ActionMediaFeed";
import { API_URL } from "@/lib/api";
import type { ActionMediaItem } from "../types/media";

/** Récupère le fil public côté serveur (rafraîchi toutes les 60 s). En cas d'API injoignable : liste vide, jamais d'erreur de page. */
export async function getMediaFeed(): Promise<ActionMediaItem[]> {
  try {
    const res = await fetch(`${API_URL}/public/media-feed`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const body = (await res.json()) as { data?: ActionMediaItem[] };
    return body.data ?? [];
  } catch {
    return [];
  }
}

type Props = {
  /** Nombre de cartes (6 sur l'accueil, tout sur /actions). */
  limit?: number;
  showFilters?: boolean;
  /** Lien « Voir toutes les images » (accueil). */
  moreHref?: string;
  tone?: "white" | "pearl";
};

/** Section visuelle prête à poser sur une page : photos, galeries et vidéos des actions terrain. */
export default async function ActionMediaSection({ limit, showFilters = true, moreHref, tone = "white" }: Props) {
  const items = await getMediaFeed();

  return (
    <section id="publications" aria-labelledby="media-title" className={`scroll-mt-24 ${tone === "pearl" ? "bg-solima-pearl" : "bg-white"}`}>
      <div className="mx-auto max-w-6xl px-4 py-14 sm:py-16">
        <header className="mb-8 border-b border-slate-200 pb-6">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-solima-red">Publications du terrain</p>
          <h2 id="media-title" className="mt-1 font-display text-2xl font-extrabold text-solima-ink sm:text-3xl">
            Nos actions en images
          </h2>
        </header>
        {/* 6 emplacements fixes (2 rangées sur ordinateur) : la grille reste structurée même sans publication. */}
        <ActionMediaFeed items={items} limit={limit} showFilters={showFilters} slots={limit ?? 6} title="Photos, galeries et vidéos" subtitle="Mises en ligne par les équipes depuis l'espace terrain" />
        {moreHref && items.length > (limit ?? 0) && (
          <div className="mt-6 text-right">
            <Link href={moreHref} className="text-sm font-semibold text-solima-red hover:underline">
              Voir toutes les images →
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
