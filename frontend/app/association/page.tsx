import Image from "next/image";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import Reveal from "@/components/Reveal";
import { Icon, type IconName } from "@/components/icons";
import { getSlots, slotImage } from "@/lib/slots";

export const metadata = { title: "L’association" };

const PILLARS: { n: string; title: string; text: string; image: string; icon: IconName }[] = [
  { n: "01", title: "Soigner", text: "Des soins de proximité adaptés aux besoins locaux.", image: "/images/action-soins.jpg", icon: "stethoscope" },
  { n: "02", title: "Rééduquer", text: "Rééducation, équipements et suivi dans la durée.", image: "/images/action-reeducation.jpg", icon: "accessibility" },
  { n: "03", title: "Inclure", text: "Dignité et autonomie des personnes handicapées.", image: "/images/action-inclusion.jpg", icon: "users" },
];

const VALUES: { icon: IconName; title: string; text: string }[] = [
  { icon: "handshake", title: "Avec les acteurs locaux", text: "Chaque action est construite avec les structures sur place." },
  { icon: "shield", title: "Transparence", text: "Statuts, rapports et bilans publiés en ligne." },
  { icon: "globe", title: "France ↔ Bénin", text: "Une équipe des deux côtés, au service du terrain." },
];

export default async function AssociationPage() {
  const slots = await getSlots();
  return (
    <div className="bg-white">
      <PageHero
        eyebrow="Qui sommes-nous ?"
        title={<>Solidarité Médicale <span className="text-red-400">pour l’Afrique</span></>}
        text="Améliorer l’accès aux soins, à la rééducation et à l’inclusion, en lien avec les acteurs locaux."
        image={slotImage(slots, "page-association")}
        chips={[{ icon: "pin", label: "Parakou, Bénin" }, { icon: "globe", label: "France" }, { icon: "heart", label: "Association solidaire" }]}
      />

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex items-center gap-4">
          <span className="h-px flex-1 bg-solima-red/70" aria-hidden="true" />
          <h2 className="font-display text-2xl font-extrabold text-solima-ink sm:text-3xl">Notre mission</h2>
          <span className="h-px flex-1 bg-solima-red/70" aria-hidden="true" />
        </div>
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {PILLARS.map((p, i) => (
            <li key={p.n}><Reveal delay={i * 120}>
              <article className="group overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-slate-200/70 transition hover:-translate-y-1 hover:shadow-soft">
                <div className="relative h-44 overflow-hidden">
                  <Image src={p.image} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover transition duration-500 group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-[#0b1730]/70 to-transparent" aria-hidden="true" />
                  <span className="absolute bottom-4 left-5 font-display text-4xl font-black text-white/90">{p.n}</span>
                </div>
                <div className="flex items-start gap-3 p-5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red-50 text-solima-red"><Icon name={p.icon} className="h-6 w-6" /></span>
                  <div>
                    <h3 className="text-lg font-extrabold text-solima-ink">{p.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{p.text}</p>
                  </div>
                </div>
              </article>
            </Reveal></li>
          ))}
        </ul>
      </section>

      <section className="bg-solima-pearl px-4 py-14">
        <div className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-3">
          {VALUES.map((v, i) => (
            <Reveal key={v.title} delay={i * 120}>
              <div className="h-full rounded-2xl bg-white p-6 text-center shadow-card">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-solima-red text-white shadow-soft"><Icon name={v.icon} className="h-7 w-7" /></span>
                <h3 className="mt-4 font-bold text-solima-ink">{v.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{v.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1730] to-[#111c34] p-8 text-white sm:p-10">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-bl-[110px] bg-solima-red/90" aria-hidden="true" />
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div>
              <h2 className="font-display text-2xl font-extrabold">Construisons des actions durables.</h2>
              <p className="mt-2 text-sm text-slate-300">Découvrez nos missions ou contribuez à leur réalisation.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/missions" className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold transition hover:bg-white/20"><Icon name="calendar" className="h-4 w-4" /> Nos missions</Link>
              <Link href="/don" className="btn-primary inline-flex items-center gap-2"><Icon name="heart" className="h-4 w-4" /> Faire un don</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
