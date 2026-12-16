import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import { Icon, type IconName } from "@/components/icons";
import SocialLinks, { getSocials } from "@/components/SocialLinks";
import { getSlots, slotImage } from "@/lib/slots";

export const metadata: Metadata = { title: "Contact & FAQ" };

const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "contact@solima-afrique.org";

const FAQ = [
  {
    q: "Comment faire un don ?",
    a: "Depuis la page « Faire un don » : par carte bancaire (Europe et international) ou par Mobile Money (MTN MoMo, Moov, Celtiis) pour le Bénin et la zone UEMOA.",
  },
  {
    q: "Puis-je obtenir un reçu fiscal ?",
    a: "Le don par carte bancaire est proposé avec reçu fiscal. Les modalités sont précisées sur la page « Faire un don » ; pour toute question, écrivez-nous.",
  },
  {
    q: "Comment devenir bénévole ?",
    a: "Médecins, kinésithérapeutes, infirmiers ou partenaires matériels peuvent déposer leur candidature depuis la page « Devenir bénévole ».",
  },
  {
    q: "Où intervient SOLIMA ?",
    a: "En France et au Bénin, notamment à Parakou, en partenariat avec le Centre de Promotion Sociale des Aveugles de Parakou.",
  },
  {
    q: "Où consulter vos bilans et statuts ?",
    a: "Dans la rubrique « Transparence & bilans » du site.",
  },
];

const CARDS: { icon: IconName; title: string; text: string; href: string; cta: string }[] = [
  { icon: "mail", title: "Nous écrire", text: "Question ou partenariat", href: `mailto:${EMAIL}`, cta: EMAIL },
  { icon: "heart", title: "Faire un don", text: "Carte ou Mobile Money", href: "/don", cta: "Soutenir SOLIMA" },
  { icon: "users", title: "Devenir bénévole", text: "Santé, logistique, matériel", href: "/benevoles", cta: "Déposer ma candidature" },
];

export default async function ContactPage() {
  const slots = await getSlots();
  const socials = await getSocials();
  return (
    <div className="bg-solima-pearl">
      <PageHero
        eyebrow="Contact & FAQ"
        title={<>Parlons de votre <span className="text-red-400">projet solidaire</span></>}
        text="Une question, une proposition ? Nous répondons rapidement."
        image={slotImage(slots, "page-contact")}
      />

      <section className="relative z-10 mx-auto -mt-8 grid max-w-5xl gap-4 px-4 sm:grid-cols-3">
        {CARDS.map((c) => (
          <a key={c.title} href={c.href} className="group flex flex-col rounded-2xl bg-white p-6 shadow-card ring-1 ring-slate-200/70 transition hover:-translate-y-1 hover:shadow-soft">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-solima-red text-white shadow-soft"><Icon name={c.icon} className="h-6 w-6" /></span>
            <span className="mt-4 font-bold text-solima-ink">{c.title}</span>
            <span className="text-sm text-slate-500">{c.text}</span>
            <span className="mt-4 flex items-center gap-1.5 break-all text-sm font-semibold text-solima-red">
              {c.cta} <Icon name="arrow-right" className="h-4 w-4 shrink-0 transition group-hover:translate-x-0.5" />
            </span>
          </a>
        ))}
      </section>

      {socials.length > 0 && (
        <section className="mx-auto mt-10 max-w-5xl px-4">
          <div className="flex flex-col items-center gap-5 rounded-3xl bg-white px-6 py-7 text-center shadow-card ring-1 ring-slate-200/70 md:flex-row md:justify-between md:text-left">
            <div>
              <h2 className="font-display text-xl font-extrabold text-solima-ink">Retrouvez SOLIMA sur les réseaux sociaux</h2>
              <p className="mt-1 text-sm text-slate-500">Suivez nos missions en images et écrivez-nous directement en message privé.</p>
            </div>
            <SocialLinks socials={socials} labels className="justify-center md:justify-end" />
          </div>
        </section>
      )}

      <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-4 py-14">
        <div className="text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-50 text-solima-red"><Icon name="bulb" className="h-6 w-6" /></span>
          <h2 className="mt-3 font-display text-2xl font-extrabold text-solima-ink sm:text-3xl">Questions fréquentes</h2>
        </div>
        <div className="mt-8 space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-2xl bg-white p-5 shadow-card ring-1 ring-slate-200/70">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-solima-ink">
                {f.q}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-solima-pearl transition group-open:rotate-180 group-open:bg-solima-red group-open:text-white">
                  <Icon name="chevron-down" className="h-4 w-4" />
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
