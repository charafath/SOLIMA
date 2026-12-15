import type { Metadata } from "next";
import Link from "next/link";
import ActionMediaSection from "@/components/ActionMediaSection";

export const metadata: Metadata = {
  title: "Nos actions & pôles d'intervention",
  description:
    "Découvrez les trois pôles d'action de SOLIMA au Bénin : soins primaires, rééducation fonctionnelle et inclusion du handicap.",
};

const detailedPoles = [
  {
    id: "soins-primaires",
    badge: "Pôle 01 — Santé communautaire",
    title: "Accès aux soins primaires",
    description:
      "Dans de nombreuses zones rurales et périurbaines du Bénin, l'éloignement géographique et le coût des consultations freinent l'accès aux soins de base. Nos équipes médicales organisent des consultations foraines gratuites.",
    items: [
      "Consultations de médecine générale adulte et pédiatrique",
      "Dépistage de l'hypertension artérielle, du diabète et des pathologies infectieuses",
      "Délivrance gratuite de médicaments essentiels avec traçabilité des lots",
      "Éducation thérapeutique et orientation vers les structures hospitalières locales",
    ],
  },
  {
    id: "reeducation",
    badge: "Pôle 02 — Mobilité & autonomie",
    title: "Rééducation fonctionnelle",
    description:
      "La kinésithérapie est essentielle pour prévenir les handicaps secondaires après un traumatisme, un AVC ou une pathologie neurologique infantile.",
    items: [
      "Bilans neuromoteurs et séances individuelles de kinésithérapie",
      "Rééducation pédiatrique et accompagnement des retards moteurs",
      "Dotation en aides techniques (béquilles, déambulateurs, attelles)",
      "Formation aux exercices d'auto-rééducation pour les familles et aidants",
    ],
  },
  {
    id: "inclusion",
    badge: "Pôle 03 — Partenariat Parakou",
    title: "Inclusion du handicap visuel et moteur",
    description:
      "SOLIMA agit en partenariat étroit avec le Centre de Promotion Sociale des Aveugles de Parakou afin de lever les barrières médicales et sociales.",
    items: [
      "Dépistages ophtalmologiques et soins spécialisés adaptés",
      "Suivi sanitaire régulier des pensionnaires et apprenants du centre",
      "Sensibilisation communautaire et soutien aux activités génératrices d'autonomie",
    ],
  },
];

export default function ActionsPage() {
  return (
    <div className="bg-white">
      <section className="border-b border-gray-200 bg-solima-pearl">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-solima-red">
            Sur le terrain
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-solima-ink md:text-4xl">
            Nos pôles d&apos;intervention au Bénin
          </h1>
          <p className="mt-3 max-w-2xl text-base text-gray-600">
            Une approche pluridisciplinaire alliant soins médicaux d&apos;urgence, rééducation
            fonctionnelle durable et soutien aux structures locales.
          </p>
        </div>
      </section>

      <ActionMediaSection />

      <section className="mx-auto max-w-6xl space-y-10 px-4 py-14">
        {detailedPoles.map((pole) => (
          <article
            key={pole.id}
            id={pole.id}
            className="grid gap-8 rounded-3xl border border-gray-200 bg-white p-8 shadow-sm md:grid-cols-12"
          >
            <div className="md:col-span-5">
              <span className="text-xs font-bold uppercase tracking-wider text-solima-red">
                {pole.badge}
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-solima-ink">{pole.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-gray-600">{pole.description}</p>
            </div>

            <div className="rounded-2xl bg-solima-pearl p-6 md:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                Actions concrètes déployées
              </p>
              <ul className="mt-4 space-y-3">
                {pole.items.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-solima-ink">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-solima-green">
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}

        <div className="rounded-3xl bg-solima-ink p-8 text-white md:flex md:items-center md:justify-between">
          <div>
            <h3 className="text-xl font-extrabold">Envie de soutenir nos prochaines interventions ?</h3>
            <p className="mt-1 text-sm text-gray-300">
              Vos dons et compétences permettent de pérenniser ces actions au Bénin.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3 md:mt-0">
            <Link href="/don" className="btn-primary">Faire un don</Link>
            <Link href="/benevoles" className="btn-secondary">Rejoindre l&apos;équipe</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
