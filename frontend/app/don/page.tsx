import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import { Icon, type IconName } from "@/components/icons";

export const metadata = {
  title: "Soutenir SOLIMA",
  description: "Don financier, don matériel ou don de temps : découvrir les façons de soutenir les missions médicales de SOLIMA.",
};

// Le paiement en ligne n'est pas encore branché (l'API répond 503) : passez à true une fois FedaPay/Kkiapay configuré.
const ONLINE_PAYMENT_READY = false;

type Way = {
  id: string; title: string; tagline: string; icon: IconName; image: string; alt: string;
  points: string[]; cta: { label: string; href: string };
};

// Photos : remplacez les fichiers de public/images (mêmes noms) par vos photos HD : aucun code à changer.
const WAYS: Way[] = [
  {
    id: "don-financier", title: "Don financier", tagline: "Un soutien précieux pour nos missions.", icon: "coins",
    image: "/images/hero-3.jpg", alt: "Enfant souriant accompagné par SOLIMA",
    points: ["Financer les actions médicales", "Soutenir les projets de santé", "Contribuer aux missions au Bénin"],
    cta: { label: "Faire un don en ligne", href: "#don-financier" },
  },
  {
    id: "don-materiel", title: "Don matériel", tagline: "Équipez nos équipes sur le terrain.", icon: "briefcase-medical",
    image: "/images/action-reeducation.jpg", alt: "Séance de rééducation aux barres parallèles",
    points: ["Équipements médicaux et de rééducation", "Trousses de soins et consommables", "Aides techniques : béquilles, attelles"],
    cta: { label: "Proposer un don matériel", href: "/partenaires/inscription" },
  },
  {
    id: "don-temps", title: "Don de temps", tagline: "Rejoignez notre équipe de bénévoles engagés.", icon: "users",
    image: "/images/action-soins.jpg", alt: "Soignante bénévole examinant un enfant",
    points: ["Participer aux missions de terrain", "Partager vos compétences médicales", "Apporter votre aide à distance"],
    cta: { label: "Devenir bénévole", href: "/benevoles" },
  },
];

const VALUES: { icon: IconName; title: string; text: string }[] = [
  { icon: "stethoscope", title: "Soins pour tous", text: "Un accès aux soins primaires et à la rééducation pour les personnes qui en sont éloignées." },
  { icon: "globe", title: "Solidarité sans frontières", text: "Des équipes de France et du Bénin qui agissent ensemble, avec les acteurs locaux." },
  { icon: "chart", title: "Impact mesurable", text: "Des actions suivies et documentées, mission après mission." },
  { icon: "shield", title: "Confiance et transparence", text: "Des contributions enregistrées et des bilans publiés dans l’espace transparence." },
];

/** Silhouette simplifiée de l'Afrique, utilisée comme motif discret. */
function AfricaMotif({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className} fill="currentColor">
      <path d="M44 3 57 4l8 6 9 2 6 10 10 8 8 4-6 10-8 8-4 10-6 10-8 12-8 12-6 2-4-8-2-12-4-12 2-10-8-6-12-2-12-4-8-10 2-10 8-10 12-6 10-4z" />
      <ellipse cx="88" cy="78" rx="3" ry="8" transform="rotate(20 88 78)" />
    </svg>
  );
}

function DonateButton({ className = "" }: { className?: string }) {
  return (
    <a href="#don-financier" className={`inline-flex items-center justify-center gap-2 rounded-xl bg-solima-red px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-red-900/30 transition hover:-translate-y-0.5 hover:bg-solima-redDark ${className}`}>
      <Icon name="heart" className="h-5 w-5" /> Faire un don maintenant
    </a>
  );
}

export default function DonPage() {
  return (
    <div className="bg-white">
      {/* 1. Bannière */}
      <section className="relative isolate overflow-hidden bg-[#0b1730]">
        <div className="absolute inset-0 -z-10 overflow-hidden lg:left-[40%]">
          <Image src="/images/hero-1.jpg" alt="Professionnelle de santé SOLIMA accompagnant une patiente" fill priority sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover object-[55%_center] animate-kenburns" />
          <div className="absolute inset-y-0 left-0 hidden w-1/2 bg-gradient-to-r from-[#0b1730] to-transparent lg:block" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b1730] via-[#0b1730]/85 to-[#0b1730]/65 lg:via-[#0b1730]/50 lg:via-40% lg:to-transparent lg:to-75%" />
        <AfricaMotif className="absolute -left-16 top-1/2 -z-10 h-[520px] w-[520px] -translate-y-1/2 text-white/[0.04]" />
        <div className="mx-auto max-w-7xl px-4 py-20 sm:py-24 lg:py-32">
          <Reveal className="max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-solima-red px-3.5 py-1.5 text-xs font-bold uppercase tracking-[.14em] text-white shadow-md">
              <Icon name="heart" className="h-3.5 w-3.5" /> Ensemble pour une santé meilleure
            </p>
            <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.05] text-white sm:text-6xl">
              Soutenir <span className="text-solima-red">SOLIMA</span>
            </h1>
            <p className="mt-4 font-display text-xl font-semibold text-red-100 sm:text-2xl">
              C’est investir dans la vie, au service de l’Afrique.
            </p>
            <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">
              Soins primaires, rééducation fonctionnelle et inclusion : chaque contribution permet à nos équipes
              d’intervenir au plus près des familles, avec les acteurs de santé locaux.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <DonateButton />
              <Link href="/actions" className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-base font-semibold text-white backdrop-blur-sm transition hover:bg-white/20">
                Découvrir notre impact <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 2. Trois formes de contribution */}
      <section className="bg-[#eef1f6] px-4 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <Reveal className="text-center">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-solima-red">Trois façons de contribuer</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-[#0b1730] sm:text-4xl">Choisissez votre forme de soutien</h2>
          </Reveal>

          <div className="mt-12 space-y-6">
            {WAYS.map((w, i) => {
              const offline = w.id === "don-financier" && !ONLINE_PAYMENT_READY;
              return (
                <Reveal key={w.id} delay={i * 100}>
                  <article id={w.id} className={`group grid scroll-mt-24 overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-card transition duration-300 hover:shadow-xl ${i % 2 ? "md:grid-cols-[3fr_2fr]" : "md:grid-cols-[2fr_3fr]"}`}>
                    <div className={`relative min-h-[220px] overflow-hidden ${i % 2 ? "md:order-last" : ""}`}>
                      <Image src={w.image} alt={w.alt} fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0b1730]/50 to-transparent" />
                    </div>
                    <div className="flex flex-col justify-center p-7 sm:p-9">
                      <div className="flex items-center gap-4">
                        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#0b1730] text-white shadow-md">
                          <Icon name={w.icon} className="h-7 w-7" />
                        </span>
                        <div>
                          <h3 className="font-display text-2xl font-extrabold text-[#0b1730]">{w.title}</h3>
                          <p className="text-sm font-semibold text-solima-red">{w.tagline}</p>
                        </div>
                      </div>
                      <ul className="mt-6 grid gap-3 sm:grid-cols-3">
                        {w.points.map((p) => (
                          <li key={p} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700 ring-1 ring-slate-100">
                            <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-solima-red" strokeWidth={3} />{p}
                          </li>
                        ))}
                      </ul>
                      {offline ? (
                        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                          <span aria-disabled="true" className="inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-solima-red/50 px-5 py-3 text-sm font-bold text-white">
                            <Icon name="clock" className="h-4 w-4" /> Don en ligne bientôt disponible
                          </span>
                          <Link href="/contact" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0b1730] hover:text-solima-red">
                            Donner dès maintenant : nous contacter <Icon name="arrow-right" className="h-4 w-4" />
                          </Link>
                        </div>
                      ) : (
                        <Link href={w.cta.href} className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-solima-red px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-solima-redDark">
                          {w.cta.label} <Icon name="arrow-right" className="h-4 w-4" />
                        </Link>
                      )}
                      {offline && <p className="mt-3 text-xs text-slate-500">Le paiement par carte et Mobile Money est en cours de mise en place : aucun paiement n’est demandé sur ce site.</p>}
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Transparence et suivi */}
      <section id="transparence" className="scroll-mt-20 px-4 py-16 sm:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_1.15fr]">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full bg-[#0b1730] px-3.5 py-1.5 text-xs font-bold uppercase tracking-[.14em] text-white">
              <Icon name="shield" className="h-3.5 w-3.5" /> Transparence et suivi
            </p>
            <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight text-[#0b1730] sm:text-4xl">
              Une gestion responsable pour un impact durable
            </h2>
            <p className="mt-4 leading-7 text-slate-600">
              Chaque don reçoit une référence unique, le matériel est suivi lot par lot et chaque mission est documentée.
              Nos statuts, rapports moraux et bilans financiers sont mis à disposition de tous.
            </p>
            <Link href="/transparence" className="mt-7 inline-flex items-center gap-2 rounded-xl border-2 border-[#0b1730] px-5 py-3 text-sm font-bold text-[#0b1730] transition hover:bg-[#0b1730] hover:text-white">
              <Icon name="file" className="h-4 w-4" /> Consulter nos documents
            </Link>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} delay={i * 100} className="flex">
                <div className="w-full rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card transition hover:-translate-y-1 hover:shadow-xl">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-red-50 text-solima-red ring-1 ring-red-100">
                    <Icon name={v.icon} className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 font-bold text-[#0b1730]">{v.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">{v.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Final */}
      <section className="relative isolate overflow-hidden bg-[#0b1730] px-4 pb-32 pt-20 text-center text-white">
        <AfricaMotif className="absolute left-1/2 top-1/2 -z-10 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 text-white/[0.05]" />
        <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-6 -z-10 h-20 w-full text-solima-red/40">
          <polyline fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" points="0,50 200,50 215,50 225,20 238,85 250,30 260,50 280,50 290,42 300,50 600,50" />
        </svg>
        <Reveal className="mx-auto max-w-2xl">
          <Icon name="activity" className="mx-auto h-10 w-10 text-solima-red" />
          <h2 className="mt-4 font-display text-3xl font-extrabold sm:text-5xl">Votre soutien fait la différence</h2>
          <p className="mx-auto mt-4 max-w-lg text-slate-300">Ensemble, rendons les soins accessibles là où ils manquent le plus.</p>
          <DonateButton className="mt-9" />
        </Reveal>
      </section>
    </div>
  );
}
