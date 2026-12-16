import { BrandIcon, SOCIAL_BRANDS, type SocialNetwork } from "./BrandLogos";
import { SERVER_API_URL } from "@/lib/server-api";

export type Social = { key: SocialNetwork; href: string; label: string; color: string; path: string };

/** Liens saisis par l'administration (Contenus → Réseaux sociaux). Un réseau sans lien n'est pas affiché. */
export async function getSocials(): Promise<Social[]> {
  try {
    const res = await fetch(`${SERVER_API_URL}/public/socials`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    const rows: { network: string; url: string }[] = await res.json();
    return rows
      .filter((r) => r.network in SOCIAL_BRANDS && r.url.startsWith("https://"))
      .map((r) => ({ key: r.network as SocialNetwork, href: r.url, ...SOCIAL_BRANDS[r.network as SocialNetwork] }));
  } catch {
    return []; // API indisponible : le site s'affiche sans les réseaux.
  }
}

/** Boutons ronds aux couleurs officielles de chaque réseau. `labels` affiche aussi le nom (page Contact). */
export default function SocialLinks({ socials, labels = false, className = "" }: { socials: Social[]; labels?: boolean; className?: string }) {
  if (!socials.length) return null;
  return (
    <ul className={`flex flex-wrap items-center gap-3 ${className}`}>
      {socials.map((s) => (
        <li key={s.key}>
          <a
            href={s.href}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`SOLIMA sur ${s.label}`}
            className={labels
              ? "flex min-h-11 items-center gap-2.5 rounded-full bg-white py-2 pl-2 pr-4 text-sm font-semibold text-solima-ink shadow-card ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-soft"
              : "grid h-11 w-11 place-items-center rounded-full bg-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg"}
          >
            <span className={labels ? "grid h-8 w-8 place-items-center rounded-full" : ""} style={labels ? { backgroundColor: `${s.color}14` } : undefined}>
              <BrandIcon path={s.path} color={s.color} className="h-5 w-5" />
            </span>
            {labels && s.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
