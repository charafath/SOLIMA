import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ActionMediaSection from "@/components/ActionMediaSection";
import PageHero from "@/components/PageHero";
import Reveal from "@/components/Reveal";
import { Icon, type IconName } from "@/components/icons";
import { getSlots, slotImage } from "@/lib/slots";

export const metadata: Metadata = {
  title: "Nos actions & pôles d'intervention",
  description:
    "Découvrez les trois pôles d'action de SOLIMA au Bénin : soins primaires, rééducation fonctionnelle et inclusion du handicap.",
};

const poles: { id: string; n: string; title: string; text: string; image: string; icon: IconName; items: string[] }[] = [
  {
    id: "soins-primaires",
    n: "01",
    title: "Accès aux soins primaires",
    text: "Des consultations foraines gratuites là où les soins sont trop loin ou trop chers.",
    image: "/images/action-soins.jpg",
    icon: "stethoscope",
    items: ["Médecine générale adulte et enfant", "Dépistage hypertension, diabète, infections", "Médicaments essentiels tracés par lot", "Orientation vers les hôpitaux locaux"],
  },
  {
    id: "reeducation",
    n: "02",
    title: "Rééducation fonctionnelle",
    text: "La kinésithérapie pour éviter qu'un traumatisme ou un AVC devienne un handicap durable.",
    image: "/images/action-reeducation.jpg",
    icon: "accessibility",
    items: ["Bilans et séances de kinésithérapie", "Rééducation pédiatrique", "Béquilles, déambulateurs, attelles", "Exercices transmis aux familles"],
  },
  {
    id: "inclusion",
    n: "03",
    title: "Inclusion du handicap",
    text: "Avec le Centre de Promotion Sociale des Aveugles de Parakou.",
    image: "/images/action-inclusion.jpg",
    icon: "users",
    items: ["Dépistages ophtalmologiques", "Suivi sanitaire des pensionnaires", "Sensibilisation et autonomie"],
  },
];

export default async function ActionsPage() {
  const slots = await getSlots();
  return (
    <div className="bg-white">
      <PageHero
        eyebrow="Sur le terrain"
        title={<>Nos pôles d&apos;intervention au <span className="text-red-400">Bénin</span></>}
        text="Soigner, rééduquer, inclure : trois pôles complémentaires, menés avec les acteurs locaux."
        image={slotImage(slots, "page-actions")}
        chips={poles.map((p) => ({ icon: p.icon, label: p.title }))}
      />

      {/* Accès rapide aux trois pôles */}
      <nav aria-label="Pôles" className="relative z-10 mx-auto -mt-8 grid max-w-6xl gap-3 px-4 sm:grid-cols-3">
        {poles.map((p) => (
          <a key={p.id} href={`#${p.id}`} className="group flex items-center gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-soft">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red-50 text-solima-red"><Icon name={p.icon} className="h-6 w-6" /></span>
            <span className="flex-1 text-sm font-bold text-solima-ink">{p.title}</span>
            <Icon name="chevron-down" className="h-4 w-4 text-slate-400 transition group-hover:translate-y-0.5" />
          </a>
        ))}
      </nav>

      <ActionMediaSection />

      <section className="bg-solima-pearl">
        <div className="mx-auto max-w-6xl space-y-8 px-4 py-14">
          {poles.map((p, i) => (
            <Reveal key={p.id}>
              <article id={p.id} className="grid scroll-mt-24 overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-slate-200/70 md:grid-cols-2">
                <div className={`relative min-h-[220px] ${i % 2 ? "md:order-2" : ""}`}>
                  <Image src={p.image} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
                  <span className="absolute left-5 top-5 rounded-full bg-white/90 px-3 py-1 font-display text-sm font-black text-solima-red shadow">{p.n}</span>
                </div>
                <div className="p-7 sm:p-9">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-solima-red text-white shadow-soft"><Icon name={p.icon} className="h-6 w-6" /></span>
                  <h2 className="mt-4 font-display text-2xl font-extrabold text-solima-ink">{p.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{p.text}</p>
                  <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                    {p.items.map((item) => (
                      <li key={item} className="flex items-start gap-2 rounded-xl bg-solima-pearl px-3 py-2.5 text-sm font-medium text-solima-ink">
                        <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-solima-green" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            </Reveal>
          ))}

          <div className="flex flex-col gap-5 rounded-3xl bg-gradient-to-br from-[#0b1730] to-[#111c34] p-8 text-white md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <Icon name="heart" className="h-10 w-10 shrink-0 text-red-400" />
              <div>
                <h3 className="font-display text-xl font-extrabold">Soutenez nos prochaines interventions</h3>
                <p className="mt-1 text-sm text-slate-300">Un don ou vos compétences font durer ces actions.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/don" className="btn-primary">Faire un don</Link>
              <Link href="/benevoles" className="inline-flex items-center rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20">Rejoindre l&apos;équipe</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
