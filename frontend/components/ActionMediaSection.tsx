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
    <section aria-labelledby="media-title" className={tone === "pearl" ? "bg-solima-pearl" : "bg-white"}>
      <div className="mx-auto max-w-6xl px-4 py-14">
        <span className="inline-block rounded-full border border-red-200/80 bg-red-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-solima-red">
          Sur le terrain
        </span>
        <h2 id="media-title" className="sr-only">
          Photos et vidéos des actions SOLIMA
        </h2>
        <div className="mt-4">
          <ActionMediaFeed
            items={items}
            limit={limit}
            showFilters={showFilters}
            emptyMessage="Les premières photos et vidéos des actions arrivent bientôt."
          />
        </div>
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
