import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import { Icon, type IconName } from "@/components/icons";

export const metadata = {
  title: "Soutenir SOLIMA",
  description: "Découvrir les façons de contribuer aux actions de solidarité médicale de SOLIMA.",
};

type Way = {
  id: string; title: string; kicker: string; text: string; image: string; alt: string; icon: IconName;
  accent: string; ring: string; points: string[];
  cta: { label: string; href: string }; note?: string;
};

// Photos : remplacez les fichiers de public/images par de vraies photos de mission (mêmes noms) : aucun code à changer.
const WAYS: Way[] = [
  {
    id: "financier", title: "Don financier", kicker: "Financer les soins", icon: "heart",
    text: "Votre don finance directement les actions menées sur le terrain avec nos partenaires locaux.",
    image: "/images/hero-3.jpg", alt: "Enfant souriant dans une salle de classe au Bénin",
    accent: "bg-solima-red", ring: "ring-red-100",
    points: ["Consultations et soins primaires", "Médicaments et consommables", "Logistique des missions"],
    cta: { label: "Nous contacter pour donner", href: "/contact" },
    note: "Le paiement en ligne (carte et Mobile Money) n’est pas encore activé : aucun paiement n’est demandé sur ce site.",
  },
  {
    id: "materiel", title: "Don matériel", kicker: "Équiper les missions", icon: "package",
    text: "Proposez du matériel adapté aux besoins réels des missions : nous vous indiquons ce qui est utile.",
    image: "/images/action-reeducation.jpg", alt: "Kinésithérapeute accompagnant un enfant aux barres parallèles",
    accent: "bg-[#0b1730]", ring: "ring-slate-200",
    points: ["Matériel médical et consommables", "Équipements de rééducation", "Aides techniques : béquilles, attelles"],
    cta: { label: "Proposer du matériel", href: "/partenaires/inscription" },
  },
  {
    id: "temps", title: "Don de temps", kicker: "Rejoindre l’équipe", icon: "stethoscope",
    text: "Professionnels de santé ou bénévoles : participez aux missions au Bénin ou apportez votre aide à distance.",
    image: "/images/action-soins.jpg", alt: "Soignante examinant un enfant",
    accent: "bg-solima-green", ring: "ring-teal-100",
    points: ["Missions de terrain au Bénin", "Appui à distance", "Médecins, kinésithérapeutes, infirmiers"],
    cta: { label: "Devenir bénévole", href: "/benevoles" },
  },
];

// Étapes décrites d'après le fonctionnement réel de l'application (références, stocks par lot, missions, documents publiés).
const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "receipt", title: "Chaque contribution est enregistrée", text: "Chaque don reçoit une référence unique ; propositions de matériel et candidatures bénévoles sont enregistrées et suivies." },
  { icon: "package", title: "Le matériel est suivi par lot", text: "Les stocks sont tracés lot par lot, de leur réception à leur utilisation en mission." },
  { icon: "stethoscope", title: "Les actions sont documentées", text: "Chaque mission fait l’objet d’un suivi terrain, illustré par des photos et des comptes rendus." },
  { icon: "file", title: "Les bilans sont publiés", text: "Rapports moraux, bilans financiers et statuts sont mis à disposition dans l’espace transparence." },
];

export default function DonPage() {
  return (
    <div className="bg-[#eef1f6]">
      {/* Accueil */}
      <section className="relative isolate overflow-hidden bg-[#0b1730]">
        <div className="absolute inset-0 -z-10 overflow-hidden lg:left-[38%]">
          <Image src="/images/hero-1.jpg" alt="" fill priority sizes="(min-width: 1024px) 62vw, 100vw" className="object-cover object-[55%_center] animate-kenburns" />
          <div className="absolute inset-y-0 left-0 hidden w-1/3 bg-gradient-to-r from-[#0b1730] to-transparent lg:block" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b1730] via-[#0b1730]/80 to-[#0b1730]/10 lg:via-[#0b1730]/60 lg:via-40% lg:to-transparent lg:to-70%" />
        <div className="absolute -bottom-px left-0 -z-10 h-24 w-1/2 bg-solima-red/90" style={{ clipPath: "polygon(0 60%, 100% 100%, 0 100%)" }} aria-hidden="true" />
        <div className="mx-auto max-w-7xl px-4 py-20 sm:py-24 lg:py-28">
          <Reveal className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[.18em] text-red-200 backdrop-blur-sm">
              <Icon name="heart" className="h-3.5 w-3.5" /> Solidarité &amp; engagement
            </p>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.1] text-white sm:text-5xl lg:text-6xl">
              Soutenir SOLIMA, c’est <span className="text-red-400">soigner</span> ensemble.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-200 sm:text-lg">
              Soins primaires, rééducation fonctionnelle et inclusion des personnes en situation de handicap :
              votre soutien rend possibles les missions menées au Bénin avec les acteurs locaux.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#soutiens" className="btn-primary px-6 py-3.5 text-base">Choisir comment aider <Icon name="arrow-right" className="h-4 w-4" /></a>
              <a href="#transparence" className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-base font-semibold text-white backdrop-blur-sm transition hover:bg-white/20">
                <Icon name="shield" className="h-5 w-5" /> Notre engagement de transparence
              </a>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-200">
              {["Soins primaires", "Rééducation fonctionnelle", "Inclusion & handicap"].map((t) => (
                <li key={t} className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-red-400" strokeWidth={3} />{t}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Trois façons d'aider */}
      <section id="soutiens" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:py-20">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-solima-red">Trois façons d’agir</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-solima-ink sm:text-4xl">Chaque soutien devient un soin</h2>
          <p className="mt-3 text-slate-600">Donnez, équipez ou engagez-vous : choisissez la contribution qui vous ressemble.</p>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {WAYS.map((w, i) => (
            <Reveal key={w.id} delay={i * 120} className="flex md:last:col-span-2 lg:last:col-span-1">
              <article id={w.id} className="group flex w-full flex-col overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-xl">
                <div className="relative h-52 overflow-hidden">
                  <Image src={w.image} alt={w.alt} fill sizes="(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b1730]/40 via-transparent to-[#0b1730]/20" />
                  <p className="absolute left-4 top-4 rounded-full bg-[#0b1730]/55 px-3 py-1 text-[11px] font-bold uppercase tracking-[.14em] text-white backdrop-blur-sm">{w.kicker}</p>
                </div>
                <div className="relative flex flex-1 flex-col px-6 pb-6 pt-9">
                  <span className={`absolute -top-7 left-6 grid h-14 w-14 place-items-center rounded-2xl text-white shadow-lg ring-4 ring-white ${w.accent}`}>
                    <Icon name={w.icon} className="h-7 w-7" />
                  </span>
                  <h3 className="font-display text-xl font-extrabold text-solima-ink">{w.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{w.text}</p>
                  <ul className="mt-5 space-y-2.5">
                    {w.points.map((p) => (
                      <li key={p} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-slate-50 ring-1 ${w.ring}`}><Icon name="check" className="h-3 w-3 text-solima-ink" strokeWidth={3} /></span>
                        {p}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-6">
                    {w.note && (
                      <p className="mb-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900 ring-1 ring-amber-100">
                        <Icon name="clock" className="h-4 w-4 shrink-0" /> {w.note}
                      </p>
                    )}
                    <Link href={w.cta.href} className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-90 ${w.accent}`}>
                      {w.cta.label} <Icon name="arrow-right" className="h-4 w-4 transition group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Transparence et suivi */}
      <section id="transparence" className="scroll-mt-20 px-4 pb-16 sm:pb-20">
        <div className="mx-auto grid max-w-7xl overflow-hidden rounded-3xl bg-white shadow-xl lg:grid-cols-[1.3fr_1fr]">
          <div className="p-7 sm:p-10 lg:p-12">
            <Reveal>
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-solima-red"><Icon name="shield" className="h-4 w-4" /> Transparence &amp; suivi</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-solima-ink">Comment votre soutien est utilisé</h2>
              <p className="mt-3 max-w-xl text-slate-600">La confiance se construit sur des preuves. Voici comment SOLIMA suit chaque contribution, de sa réception jusqu’au terrain.</p>
            </Reveal>
            <ol className="mt-8 space-y-1">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative pb-6 last:pb-0">
                  {i < STEPS.length - 1 && <span className="absolute left-6 top-12 h-[calc(100%-3rem)] w-px bg-slate-200" aria-hidden="true" />}
                  <Reveal delay={i * 100} className="flex gap-4">
                    <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-50 text-solima-red ring-1 ring-red-100">
                      <Icon name={s.icon} className="h-5 w-5" />
                      <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-[#0b1730] text-[10px] font-bold text-white">{i + 1}</span>
                    </span>
                    <div className="pt-1">
                      <h3 className="font-bold text-solima-ink">{s.title}</h3>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{s.text}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
            <Link href="/transparence" className="btn-secondary mt-8">
              <Icon name="file" className="h-4 w-4" /> Consulter les documents publiés
            </Link>
          </div>
          <div className="relative min-h-[320px] bg-[#0b1730]">
            <Image src="/images/hero-2.jpg" alt="Séance de rééducation fonctionnelle avec un enfant" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover object-[40%_15%]" />
            {/* voile marine : photo d'ambiance (source basse définition, à remplacer par une photo HD) */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b1730] via-[#0b1730]/55 to-[#0b1730]/25" />
            <figure className="absolute inset-x-6 bottom-6 rounded-2xl bg-white/10 p-5 text-white ring-1 ring-white/20 backdrop-blur-md sm:inset-x-8 sm:bottom-8">
              <span className="font-display text-4xl font-black leading-none text-red-400" aria-hidden="true">“</span>
              <blockquote className="-mt-2 text-lg font-semibold leading-snug">Soigner, rééduquer, inclure : rendre à chacun sa place et son autonomie.</blockquote>
              <figcaption className="mt-2 text-xs text-slate-300">La mission de SOLIMA</figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Appel final */}
      <section className="px-4 pb-16 sm:pb-20">
        <Reveal className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-gradient-to-br from-solima-red to-[#7f1010] px-7 py-10 text-white shadow-xl sm:px-12">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10" aria-hidden="true" />
          <div className="absolute -bottom-20 right-24 h-40 w-40 rounded-full bg-white/5" aria-hidden="true" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-5">
              <span className="hidden shrink-0 rounded-2xl bg-white p-2.5 shadow-lg sm:block">
                <Image src="/logo.png" alt="" width={64} height={64} className="h-14 w-auto" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-extrabold sm:text-3xl">Une question avant de vous engager ?</h2>
                <p className="mt-1.5 text-red-100">Notre équipe vous répond et vous oriente vers la contribution la plus utile.</p>
              </div>
            </div>
            <Link href="/contact" className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-solima-ink shadow transition hover:-translate-y-0.5 hover:bg-red-50">
              <Icon name="mail" className="h-4 w-4 text-solima-red" /> Contacter SOLIMA
            </Link>
          </div>
        </Reveal>
        <p className="mt-6 text-center font-display text-sm italic text-slate-500">Solidarité • Santé • Espoir</p>
      </section>
    </div>
  );
}
