import { SERVER_API_URL } from "./server-api";

/** Emplacements d'images du site, choisis dans Tableau de bord → Emplacements (mêmes clés que SiteMediaController::SLOTS). */
export const SLOTS = [
  { key: "accueil-diapo-1", group: "Accueil — grand diaporama", label: "Diapositive 1 (accès aux soins)", image: "/images/hero-1.jpg" },
  { key: "accueil-diapo-2", group: "Accueil — grand diaporama", label: "Diapositive 2 (rééducation)", image: "/images/hero-2.jpg" },
  { key: "accueil-diapo-3", group: "Accueil — grand diaporama", label: "Diapositive 3 (inclusion)", image: "/images/hero-3.jpg" },
  { key: "accueil-soins", group: "Accueil — Nos actions", label: "Carte « Soins primaires »", image: "/images/action-soins.jpg" },
  { key: "accueil-reeducation", group: "Accueil — Nos actions", label: "Carte « Rééducation fonctionnelle »", image: "/images/action-reeducation.jpg" },
  { key: "accueil-inclusion", group: "Accueil — Nos actions", label: "Carte « Inclusion & handicap »", image: "/images/action-inclusion.jpg" },
  { key: "page-actions", group: "Bandeaux des pages", label: "Page Actions", image: "/images/hero-2.jpg" },
  { key: "page-association", group: "Bandeaux des pages", label: "Page Association", image: "/images/hero-1.jpg" },
  { key: "page-missions", group: "Bandeaux des pages", label: "Page Missions", image: "/images/hero-3.jpg" },
  { key: "page-contact", group: "Bandeaux des pages", label: "Page Contact", image: "/images/hero-3.jpg" },
  { key: "page-benevoles", group: "Bandeaux des pages", label: "Page Bénévoles", image: "/images/action-reeducation.jpg" },
  { key: "page-devenir-partenaire", group: "Bandeaux des pages", label: "Page Devenir partenaire", image: "/images/action-inclusion.jpg" },
  { key: "page-transparence", group: "Bandeaux des pages", label: "Page Transparence", image: "/images/hero-1.jpg" },
] as const;

export type SlotKey = (typeof SLOTS)[number]["key"];
export type SlotImages = Partial<Record<SlotKey, { image_url: string; alt: string | null }>>;

/** Images choisies par l'équipe (vide si l'API ne répond pas : les images d'origine restent affichées). */
export async function getSlots(): Promise<SlotImages> {
  try {
    const res = await fetch(`${SERVER_API_URL}/public/site-slots`, { next: { revalidate: 300 } });
    return res.ok ? await res.json() : {};
  } catch {
    return {};
  }
}

/** Image d'un emplacement : celle choisie par l'équipe, sinon l'image d'origine. */
export const slotImage = (slots: SlotImages, key: SlotKey) =>
  slots[key]?.image_url ?? SLOTS.find((s) => s.key === key)!.image;

/** Les images envoyées viennent de l'API (autre domaine) : affichées telles quelles, déjà réduites par le serveur. */
export const isRemote = (src: string) => /^https?:\/\//.test(src);
