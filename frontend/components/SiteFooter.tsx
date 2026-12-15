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

export default function SiteFooter() {
  const socials = SOCIALS.filter((s) => s.href);

  return (
    <footer className="bg-solima-ink text-slate-300">
      <NewsletterForm />
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-6 lg:flex-row">
        <Link href="/" className="flex items-center gap-3" aria-label="SOLIMA — Accueil">
          <span className="rounded-xl bg-white p-1.5">
            <Image src="/logo.png" alt="" width={34} height={36} />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-xl font-extrabold text-white">SOLIMA</span>
            <span className="block text-[11px] italic text-slate-300">Solidarité Médicale pour l&apos;Afrique</span>
          </span>
        </Link>

        <nav aria-label="Pied de page" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm">
          <Link href="/mentions-legales" className="hover:text-white">Mentions légales</Link>
          <span aria-hidden="true" className="text-slate-600">|</span>
          <Link href="/confidentialite" className="hover:text-white">Politique de confidentialité</Link>
          <span aria-hidden="true" className="text-slate-600">|</span>
          <Link href="/contact#faq" className="hover:text-white">FAQ</Link>
          <span aria-hidden="true" className="text-slate-600">|</span>
          <Link href="/contact" className="hover:text-white">Contact</Link>
        </nav>

        <div className="flex items-center gap-3">
          {socials.map((s) => (
            <a
              key={s.name}
              href={s.href}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={s.label}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-500 text-white transition hover:bg-white/10"
            >
              <Icon name={s.name} className="h-4 w-4" />
            </a>
          ))}
          <a
            href="#top"
            aria-label="Retour en haut de page"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-solima-red text-white shadow-md transition hover:bg-solima-redDark"
          >
            <Icon name="chevron-up" className="h-5 w-5" strokeWidth={2.5} />
          </a>
        </div>
      </div>

      <div className="border-t border-slate-800 py-3 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} SOLIMA — Solidarité Médicale pour l&apos;Afrique. Tous droits réservés.
        {" · "}
        <Link href="/terrain" className="underline-offset-2 hover:text-white hover:underline">
          Espace équipe
        </Link>
      </div>
    </footer>
  );
}
