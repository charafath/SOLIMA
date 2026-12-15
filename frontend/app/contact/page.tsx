import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";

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

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="font-display text-3xl font-extrabold text-solima-ink">Contact</h1>
      <p className="mt-3 text-slate-700">Une question, une proposition de partenariat ? Écrivez-nous, nous vous répondons rapidement.</p>

      <a
        href={`mailto:${EMAIL}`}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-solima-red px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-solima-redDark"
      >
        <Icon name="arrow-right" className="h-4 w-4" /> {EMAIL}
      </a>

      <section id="faq" className="mt-14 scroll-mt-24">
        <h2 className="font-display text-2xl font-extrabold text-solima-ink">Questions fréquentes</h2>
        <div className="mt-5 space-y-3">
          {FAQ.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-slate-200 bg-white p-4 open:shadow-card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-solima-ink">
                {f.q}
                <Icon name="chevron-down" className="h-4 w-4 shrink-0 transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-700">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-8 text-sm text-slate-600">
          <Link href="/don" className="font-semibold text-solima-red underline">Faire un don</Link> ·{" "}
          <Link href="/benevoles" className="font-semibold text-solima-red underline">Devenir bénévole</Link>
        </p>
      </section>
    </div>
  );
}
