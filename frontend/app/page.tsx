import Image from "next/image";
import Link from "next/link";
import { getMediaFeed } from "@/components/ActionMediaSection";
import NewsFeed from "@/components/NewsFeed";
import HeroCarousel from "@/components/home/HeroCarousel";
import HomeStats from "@/components/home/HomeStats";
import HomeActions from "@/components/home/HomeActions";
import HomeMissions from "@/components/home/HomeMissions";
import { Icon } from "@/components/icons";
import { getSlots } from "@/lib/slots";

export default async function HomePage() {
  // Vidéo du bouton « lecture » : NEXT_PUBLIC_HERO_VIDEO_URL, sinon la dernière vidéo publiée depuis l'espace terrain.
  const [feed, slots] = await Promise.all([getMediaFeed(), getSlots()]);
  const slides = (["accueil-diapo-1", "accueil-diapo-2", "accueil-diapo-3"] as const).map((k) => slots[k] && { src: slots[k].image_url, alt: slots[k].alt ?? "" });
  const heroVideo =
    process.env.NEXT_PUBLIC_HERO_VIDEO_URL || feed.find((i) => i.media_type === "video" && i.video_url)?.video_url || null;

  // Chaque section lit l'API et se masque si elle est vide : un contenu publié depuis le tableau de bord apparaît seul.
  return (
    <div className="bg-[#eef1f6]">
      <HeroCarousel videoUrl={heroVideo} images={slides} />
      <HomeStats />
      <HomeActions slots={slots} />
      <HomeMissions />

      <div id="actualites" className="scroll-mt-24">
        <NewsFeed />
      </div>

      <section className="mx-auto max-w-7xl px-3 pb-14 sm:px-4">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#0b1730] to-[#111c34] p-5 text-white shadow-xl sm:rounded-3xl sm:p-10">
          <div className="absolute -right-10 -top-10 h-28 w-28 rounded-bl-[80px] bg-gradient-to-br from-solima-red to-[#7f1010] opacity-90 sm:h-56 sm:w-56 sm:rounded-bl-[120px]" aria-hidden="true" />
          <div className="relative flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-5">
              <span className="hidden shrink-0 rounded-2xl bg-white p-2.5 shadow-lg sm:block">
                <Image src="/logo.png" alt="" width={64} height={64} className="h-14 w-auto" />
              </span>
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-[.18em] text-red-400">Rejoignez l&apos;équipe</p>
                <h2 className="mt-2 text-balance font-display text-xl font-extrabold leading-snug md:text-3xl">
                  Médecins, kinésithérapeutes, infirmiers ou partenaires ?
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-300 md:text-base">
                  Participez aux prochaines missions au Bénin ou contribuez à l&apos;acheminement d&apos;équipements médicaux.
                </p>
              </div>
            </div>
            <div className="relative flex flex-col gap-3 min-[480px]:flex-row min-[480px]:flex-wrap">
              <Link href="/benevoles" className="btn-primary min-h-11 inline-flex items-center gap-2">
                Déposer ma candidature <Icon name="arrow-right" className="h-4 w-4" />
              </Link>
              <Link
                href="/devenir-partenaire"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-[.98]"
              >
                <Icon name="handshake" className="h-4 w-4" /> Devenir partenaire
              </Link>
            </div>
          </div>
        </div>
        <p className="mt-6 text-center font-display text-sm italic text-slate-500">Solidarité • Santé • Espoir</p>
      </section>
    </div>
  );
}
