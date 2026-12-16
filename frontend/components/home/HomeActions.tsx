import Image from "next/image";
import Link from "next/link";
import { Icon, type IconName } from "../icons";
import PaymentLogos from "./PaymentLogos";
import Reveal from "../Reveal";
import { isRemote, slotImage, type SlotImages, type SlotKey } from "@/lib/slots";

const ACTIONS: { title: string; text: string; slot: SlotKey; icon: IconName; href: string }[] = [
  { title: "Soins primaires", text: "Des soins de qualité pour tous.", slot: "accueil-soins", icon: "plus", href: "/actions" },
  { title: "Rééducation fonctionnelle", text: "Retrouver l’autonomie.", slot: "accueil-reeducation", icon: "accessibility", href: "/actions" },
  { title: "Inclusion & handicap", text: "Une société plus inclusive.", slot: "accueil-inclusion", icon: "users", href: "/actions" },
];

export default function HomeActions({ slots = {} }: { slots?: SlotImages }) {
  return (
    <section aria-labelledby="actions-title" className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          <div className="flex items-center gap-4">
            <span className="h-px flex-1 bg-solima-red/70" aria-hidden="true" />
            <h2 id="actions-title" className="font-display text-2xl font-extrabold text-solima-ink sm:text-3xl">
              Nos actions au <span className="text-solima-red">Bénin</span>
            </h2>
            <span className="h-px flex-1 bg-solima-red/70" aria-hidden="true" />
          </div>

          <ul className="mt-5 grid gap-5 sm:grid-cols-3">
            {ACTIONS.map((a, i) => (
              <li key={a.title}><Reveal delay={i * 120}>
                <Link
                  href={a.href}
                  className="group block overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-soft"
                >
                  <span className="relative block h-36 overflow-hidden min-[480px]:h-44 sm:h-36">
                    <Image
                      src={slotImage(slots, a.slot)}
                      alt={slots[a.slot]?.alt ?? ""}
                      unoptimized={isRemote(slotImage(slots, a.slot))}
                      fill
                      sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 100vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  </span>
                  <span className="flex items-center gap-3 p-4">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-solima-red">
                      <Icon name={a.icon} className="h-6 w-6" strokeWidth={2.25} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-solima-ink">{a.title}</span>
                      <span className="block text-xs text-slate-600 underline decoration-red-200 underline-offset-4">{a.text}</span>
                    </span>
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-solima-red text-white transition group-hover:translate-x-0.5">
                      <Icon name="arrow-right" className="h-4 w-4" strokeWidth={2.5} />
                    </span>
                  </span>
                </Link>
              </Reveal></li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl bg-gradient-to-r from-red-100 to-red-50 p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <Icon name="bulb" className="h-11 w-11 shrink-0 text-solima-red" strokeWidth={1.5} />
              <div>
                <p className="font-display text-xl font-extrabold text-solima-ink">Chaque geste compte</p>
                <p className="text-sm text-slate-800">
                  Soutenez nos actions en faisant un don par carte bancaire ou Mobile Money.
                </p>
              </div>
            </div>
            <PaymentLogos />
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <aside className="rounded-3xl bg-solima-red p-6 text-center text-white shadow-soft" aria-labelledby="support-title">
            <h2 id="support-title" className="font-display text-2xl font-extrabold">Soutenez SOLIMA</h2>
            <p className="mt-3 text-sm">Votre don change des vies au Bénin et ailleurs en Afrique.</p>
            <Link
              href="/don"
              className="mt-5 flex items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold text-solima-ink shadow transition hover:bg-red-50"
            >
              <Icon name="heart" className="h-4 w-4 fill-solima-red text-solima-red" />
              Faire un don maintenant
            </Link>
            <div className="my-3 flex items-center gap-3 text-xs font-semibold" aria-hidden="true">
              <span className="h-px flex-1 bg-white/50" /> ou <span className="h-px flex-1 bg-white/50" />
            </div>
            <Link
              href="/benevoles"
              className="flex items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold text-solima-ink shadow transition hover:bg-red-50"
            >
              <Icon name="handshake" className="h-5 w-5" />
              Proposer votre aide
            </Link>
          </aside>
          <p className="hidden text-center font-display text-sm italic text-solima-ink lg:block">
            Solidarité • Santé • Espoir
          </p>
        </div>
      </div>
    </section>
  );
}
