import Link from "next/link";
import ActionMediaSection, { getMediaFeed } from "@/components/ActionMediaSection";
import NewsFeed from "@/components/NewsFeed";
import HeroCarousel from "@/components/home/HeroCarousel";
import HomeStats from "@/components/home/HomeStats";
import HomeActions from "@/components/home/HomeActions";

export default async function HomePage() {
  // Vidéo du bouton « lecture » : NEXT_PUBLIC_HERO_VIDEO_URL, sinon la dernière vidéo publiée depuis l'espace terrain.
  const feed = await getMediaFeed();
  const heroVideo =
    process.env.NEXT_PUBLIC_HERO_VIDEO_URL || feed.find((i) => i.media_type === "video" && i.video_url)?.video_url || null;

  return (
    <>
      <HeroCarousel videoUrl={heroVideo} />
      <HomeStats />
      <HomeActions />

      <div id="actualites" className="scroll-mt-24">
        <ActionMediaSection limit={6} showFilters={false} moreHref="/actions" tone="pearl" />
      </div>

      <div id="nouvelles" className="scroll-mt-24">
        <NewsFeed />
      </div>

      <section className="bg-solima-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-red-400">
              Rejoignez l&apos;équipe
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight md:text-3xl">
              Médecins, kinésithérapeutes, infirmiers ou partenaires matériels ?
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300 md:text-base">
              Participez aux prochaines missions au Bénin ou contribuez à l&apos;acheminement
              d&apos;équipements médicaux.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/benevoles" className="btn-primary">
              Déposer ma candidature
            </Link>
            <Link
              href="/transparence"
              className="inline-flex items-center justify-center rounded-xl border border-slate-700 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-white/10"
            >
              Nos bilans &amp; statuts
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
