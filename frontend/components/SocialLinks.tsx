import { BrandIcon, SOCIAL_BRANDS, type SocialNetwork } from "./BrandLogos";

// Liens des pages officielles de SOLIMA (variables Vercel). Un réseau sans lien n'est pas affiché.
const WHATSAPP = process.env.NEXT_PUBLIC_SOCIAL_WHATSAPP?.replace(/\D/g, "");
const LINKS: Record<SocialNetwork, string | undefined> = {
  facebook: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK,
  instagram: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM,
  whatsapp: WHATSAPP ? `https://wa.me/${WHATSAPP}` : undefined,
  youtube: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE,
  tiktok: process.env.NEXT_PUBLIC_SOCIAL_TIKTOK,
  x: process.env.NEXT_PUBLIC_SOCIAL_X,
};

export const SOCIALS = (Object.keys(LINKS) as SocialNetwork[])
  .filter((k) => LINKS[k])
  .map((k) => ({ key: k, href: LINKS[k] as string, ...SOCIAL_BRANDS[k] }));

/** Boutons ronds aux couleurs officielles de chaque réseau. `labels` affiche aussi le nom (page Contact). */
export default function SocialLinks({ labels = false, className = "" }: { labels?: boolean; className?: string }) {
  if (!SOCIALS.length) return null;
  return (
    <ul className={`flex flex-wrap items-center gap-3 ${className}`}>
      {SOCIALS.map((s) => (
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
