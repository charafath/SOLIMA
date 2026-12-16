import Image from "next/image";
import Link from "next/link";
import { Icon, type IconName } from "./icons";
import NewsletterForm from "./NewsletterForm";

// Les liens réseaux sociaux se configurent par variables d'environnement : un réseau non renseigné n'est pas affiché.
const SOCIALS: { name: IconName; label: string; href?: string }[] = [
  { name: "facebook", label: "Facebook", href: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK },
  { name: "youtube", label: "YouTube", href: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE },
  { name: "linkedin", label: "LinkedIn", href: process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN },
  { name: "x", label: "X", href: process.env.NEXT_PUBLIC_SOCIAL_X },
];

const LINKS = [
  { label: "Mentions légales", href: "/mentions-legales" },
  { label: "Politique de confidentialité", href: "/confidentialite" },
  { label: "FAQ", href: "/contact#faq" },
  { label: "Contact", href: "/contact" },
];

export default function SiteFooter() {
  const socials = SOCIALS.filter((s) => s.href);

  return (
    <footer className="bg-solima-ink text-slate-300">
      <NewsletterForm />
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[1fr_auto_auto] lg:items-center lg:gap-12 lg:py-8">
        <div className="flex flex-col items-center gap-3 text-center lg:items-start lg:text-left">
          <Link href="/" className="flex items-center gap-3" aria-label="SOLIMA — Accueil">
            <span className="rounded-2xl bg-white p-2 shadow-lg">
              <Image src="/logo.png" alt="" width={44} height={46} className="h-11 w-auto" />
            </span>
            <span className="text-left leading-tight">
              <span translate="no" className="notranslate block font-display text-2xl font-extrabold text-white">SOLIMA</span>
              <span className="block text-xs italic text-slate-300">Solidarité Médicale pour l&apos;Afrique</span>
            </span>
          </Link>
          <p className="max-w-xs text-sm text-slate-400">Soins, rééducation et inclusion, entre la France et le Bénin.</p>
        </div>

        <nav aria-label="Pied de page">
          <ul className="grid grid-cols-2 gap-2 text-sm font-medium sm:flex sm:flex-wrap sm:justify-center sm:gap-x-6 sm:gap-y-1">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="flex min-h-11 items-center justify-center rounded-xl bg-white/5 px-3 text-center ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white sm:bg-transparent sm:px-1 sm:ring-0 sm:hover:bg-transparent">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center justify-center gap-3">
          {socials.map((s) => (
            <a
              key={s.name}
              href={s.href}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={s.label}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-500 text-white transition hover:border-white hover:bg-white/10"
            >
              <Icon name={s.name} className="h-4 w-4" />
            </a>
          ))}
          <a
            href="#top"
            aria-label="Retour en haut de page"
            className="group inline-flex h-11 items-center gap-2 rounded-full bg-solima-red pl-4 pr-5 text-sm font-semibold text-white shadow-lg shadow-red-950/40 transition hover:bg-solima-redDark active:scale-95"
          >
            <Icon name="chevron-up" className="h-5 w-5 transition group-hover:-translate-y-0.5" strokeWidth={2.5} />
            Haut de page
          </a>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-center text-xs leading-relaxed text-slate-400">
        <p>© {new Date().getFullYear()} SOLIMA — Solidarité Médicale pour l&apos;Afrique.</p>
        <p className="mt-1">
          Tous droits réservés ·{" "}
          <Link href="/terrain" className="inline-block py-2 underline-offset-2 hover:text-white hover:underline">
            Espace équipe
          </Link>
        </p>
      </div>
    </footer>
  );
}
