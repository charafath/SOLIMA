/**
 * Contenu de démonstration (simulations) affiché quand l'API est vide ou injoignable.
 * Activé UNIQUEMENT si NEXT_PUBLIC_DEMO_CONTENT=true (frontend/.env.local) : sans ce réglage, en production, rien de fictif n'apparaît.
 */
export const DEMO_ENABLED = process.env.NEXT_PUBLIC_DEMO_CONTENT === "true";

/** Renvoie les données réelles si elles existent, sinon la simulation (si le mode démo est activé). */
export function withDemo<T>(real: T[], demo: T[]): T[] {
  return real.length || !DEMO_ENABLED ? real : demo;
}

const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString().slice(0, 10);

export const DEMO_COUNTERS = [
  { key: "patients", label: "Patients soignés", value: 4320 },
  { key: "sessions", label: "Séances de rééducation", value: 1280 },
  { key: "missions", label: "Missions réalisées", value: 12 },
];

export const DEMO_MISSIONS = [
  {
    id: -1, title: "Campagne de santé à Parakou", location: "Parakou, Bénin", host_structure: "Centre de Promotion Sociale des Aveugles",
    starts_on: daysFromNow(-3), ends_on: daysFromNow(9), status: "ongoing",
    summary: "Consultations de médecine générale, dépistages visuels et séances de kinésithérapie pour les pensionnaires et les familles du quartier.",
  },
  {
    id: -2, title: "Mission pluridisciplinaire & appareillage", location: "Tchaourou, Bénin", host_structure: "Dispensaires partenaires du Borgou",
    starts_on: daysFromNow(45), ends_on: daysFromNow(59), status: "planned",
    summary: "Médecins, kinésithérapeutes et infirmiers mobilisés avec une dotation de béquilles, attelles et fauteuils roulants.",
  },
  {
    id: -3, title: "Soins primaires & rééducation", location: "Parakou, Bénin", host_structure: "Centre de santé communautaire",
    starts_on: daysFromNow(-70), ends_on: daysFromNow(-56), status: "done",
    summary: "500 bénéficiaires reçus en deux semaines et 240 séances de rééducation fonctionnelle réalisées.",
  },
];

export const DEMO_NEWS = [
  {
    id: -1, title: "Mission réussie à Parakou : plus de 500 bénéficiaires reçus", category: "Terrain", location: "Parakou, Bénin",
    excerpt: "Pendant deux semaines, notre équipe a assuré consultations, dépistages et suivis de rééducation auprès des familles.",
    cover_image_url: "/images/action-soins.jpg", media_type: "image" as const, video_url: null, published_at: daysFromNow(-2),
  },
  {
    id: -2, title: "Rééducation : retrouver la marche après un accident", category: "Rééducation", location: "Parakou",
    excerpt: "Le parcours d’Aïcha, accompagnée chaque semaine par nos kinésithérapeutes bénévoles.",
    cover_image_url: "/images/action-reeducation.jpg", media_type: "image" as const, video_url: null, published_at: daysFromNow(-9),
  },
  {
    id: -3, title: "Une société plus inclusive pour les personnes en situation de handicap", category: "Inclusion", location: "Bénin",
    excerpt: "Ateliers de sensibilisation et remise de matériel adapté dans trois écoles.",
    cover_image_url: "/images/action-inclusion.jpg", media_type: "image" as const, video_url: null, published_at: daysFromNow(-16),
  },
  {
    id: -4, title: "Appel à bénévoles pour la prochaine mission", category: "Recrutement", location: "France & Bénin",
    excerpt: "Médecins, kinésithérapeutes et infirmiers : déposez votre candidature en ligne.",
    cover_image_url: "/images/hero-2.jpg", media_type: "image" as const, video_url: null, published_at: daysFromNow(-24),
  },
];
