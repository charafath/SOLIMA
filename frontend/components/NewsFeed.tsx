import Link from "next/link";

import { SERVER_API_URL } from "@/lib/server-api";
export type NewsPost = {
  id: number;
  slug: string;
  title: string;
  category: string;
  location: string | null;
  excerpt: string;
  cover_image_url: string | null;
  published_at: string | null;
};


const FALLBACK_NEWS: NewsPost[] = [
  {
    id: 1,
    slug: "mission-parakou-centre-aveugles",
    title: "Mission médicale et rééducation au Centre de Promotion Sociale des Aveugles de Parakou",
    category: "Terrain",
    location: "Parakou, Bénin",
    excerpt:
      "Consultations de médecine générale, dépistages visuels et séances de kinésithérapie menés auprès des pensionnaires et riverains.",
    cover_image_url: null,
    published_at: "2026-12-03",
  },
  {
    id: 2,
    slug: "dotation-materiel-orthopedique-benin",
    title: "Acheminement d’un lot de matériel de rééducation et de consommables médicaux",
    category: "Logistique",
    location: "Cotonou & Parakou",
    excerpt:
      "Béquilles, attelles et trousses de soins primaires intégrés à notre inventaire terrain pour les prochaines interventions.",
    cover_image_url: null,
    published_at: "2026-11-21",
  },
  {
    id: 3,
    slug: "appel-benevoles-sante-2027",
    title: "Ouverture des candidatures bénévoles pour les prochaines missions au Bénin",
    category: "Recrutement",
    location: "France & Bénin",
    excerpt:
      "Médecins généralistes, kinésithérapeutes et infirmiers peuvent désormais déposer leur dossier en ligne.",
    cover_image_url: null,
    published_at: "2026-11-10",
  },
];

async function getNews(): Promise<NewsPost[]> {
  try {
    const res = await fetch(`${SERVER_API_URL}/public/news`, { next: { revalidate: 300 } });
    if (!res.ok) return FALLBACK_NEWS;
    const data = (await res.json()) as NewsPost[];
    return data.length > 0 ? data : FALLBACK_NEWS;
  } catch {
    return FALLBACK_NEWS;
  }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "Récent";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "Récent";
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}

export default async function NewsFeed() {
  const posts = await getNews();

  return (
    <section aria-labelledby="news-title" className="border-t border-slate-200/80 bg-solima-pearl">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-block rounded-full border border-red-200/80 bg-red-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-solima-red">
              Journal de terrain
            </span>
            <h2 id="news-title" className="mt-3 text-2xl font-extrabold tracking-tight text-solima-ink md:text-3xl">
              Dernières actualités au Bénin
            </h2>
          </div>
          <Link href="/missions" className="text-sm font-semibold text-solima-red hover:underline">
            Voir toutes nos missions →
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {posts.slice(0, 3).map((post) => (
            <article
              key={post.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-solima-ink">
                    {post.category}
                  </span>
                  {post.location && (
                    <span className="font-medium text-slate-500">{post.location}</span>
                  )}
                </div>

                <h3 className="mt-4 text-lg font-bold leading-snug text-solima-ink">
                  {post.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{post.excerpt}</p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                <time dateTime={post.published_at ?? undefined}>
                  {formatDate(post.published_at)}
                </time>
                <Link
                  href="/missions"
                  className="font-semibold text-solima-ink transition hover:text-solima-red"
                >
                  Lire la suite →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
