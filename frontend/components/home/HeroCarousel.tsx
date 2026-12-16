"use client";

import Image from "next/image";
import { isRemote } from "@/lib/slots";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "../icons";
import { getEmbedVideoUrl } from "@/lib/video";

type Slide = {
  image: string;
  before: string;
  highlight: string;
  subtitle: string;
  quote?: { text: string; author: string };
};

// Remplacez public/images/hero-1.jpg, hero-2.jpg, hero-3.jpg par vos photos HD (≈ 1600×700) : aucun code à changer.
const SLIDES: Slide[] = [
  {
    image: "/images/hero-1.jpg",
    before: "Ensemble, faisons avancer l’accès aux soins ",
    highlight: "en Afrique",
    subtitle: "Soins primaires, rééducation fonctionnelle et inclusion sociale pour tous.",
    quote: { text: "Grâce à SOLIMA, nous avons retrouvé l’espoir.", author: "Bénéficiaire au Bénin" },
  },
  {
    image: "/images/hero-2.jpg",
    before: "Rééducation fonctionnelle : retrouver ",
    highlight: "l’autonomie",
    subtitle: "Kinésithérapie et matériel orthopédique pour redonner de la mobilité.",
  },
  {
    image: "/images/hero-3.jpg",
    before: "Pour une société plus ",
    highlight: "inclusive",
    subtitle: "Un accompagnement des personnes en situation de handicap, à Parakou.",
  },
];

const INTERVAL_MS = 7000;

/** images : photos choisies dans Tableau de bord → Emplacements (sinon celles d’origine). */
export default function HeroCarousel({ videoUrl, images = [] }: { videoUrl?: string | null; images?: ({ src: string; alt: string } | undefined)[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);

  const touchX = useRef<number | null>(null);
  const go = useCallback((i: number) => setIndex((i + SLIDES.length) % SLIDES.length), []);

  // Défilement automatique, sauf survol/focus, vidéo ouverte ou préférence « réduire les animations ».
  useEffect(() => {
    if (paused || videoOpen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL_MS);
    return () => clearInterval(t);
  }, [paused, videoOpen]);

  useEffect(() => {
    if (!videoOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setVideoOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [videoOpen]);

  const embed = getEmbedVideoUrl(videoUrl);

  return (
    <section aria-roledescription="carrousel" aria-label="À la une" className="mx-auto max-w-7xl px-3 pt-3 sm:px-4 sm:pt-5">
      <div
        className="relative grid touch-pan-y overflow-hidden rounded-[1.75rem] bg-[#0b1730] shadow-xl shadow-slate-900/10 sm:block sm:h-[480px] sm:rounded-3xl sm:bg-slate-900 lg:h-[520px]"
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true); }}
        onTouchEnd={(e) => {
          // glisser du doigt : diapositive suivante / précédente
          const dx = touchX.current === null ? 0 : e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 45) go(index + (dx < 0 ? 1 : -1));
          touchX.current = null; setPaused(false);
        }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        {SLIDES.map((s, i) => (
          <div
            key={s.image}
            aria-hidden={i !== index}
            className={`col-start-1 row-start-1 flex flex-col transition-opacity duration-700 sm:absolute sm:inset-0 sm:block ${i === index ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {/* photos panoramiques (≈ 2,6:1) : en paysage sur mobile pour ne pas les recadrer ni les agrandir */}
            <div className="relative aspect-[2/1] overflow-hidden sm:absolute sm:inset-0 sm:aspect-auto">
              <Image
                src={images[i]?.src ?? s.image}
                alt={images[i]?.alt ?? ""}
                unoptimized={isRemote(images[i]?.src ?? "")}
                fill
                priority={i === 0}
                sizes="(min-width: 1280px) 1280px, 100vw"
                className={`object-cover object-center sm:object-[70%_center] ${i === index ? "animate-kenburns" : ""}`}
              />
              <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0b1730] to-transparent sm:hidden" aria-hidden="true" />
            </div>
            {/* voile sombre à gauche pour la lisibilité du texte */}
            <div className="absolute inset-0 hidden bg-gradient-to-r from-slate-950/80 via-slate-900/35 to-transparent sm:block" />
            {/* virgule rouge décorative en bas à gauche */}
            <div
              className="absolute bottom-0 left-0 hidden h-40 w-2/5 bg-solima-red sm:block"
              style={{ clipPath: "polygon(0 45%, 100% 100%, 0 100%)" }}
              aria-hidden="true"
            />

            <div className={`relative flex flex-1 flex-col px-5 pb-12 pt-3 transition-all sm:absolute sm:inset-0 delay-200 duration-700 sm:justify-center sm:px-16 sm:pb-16 lg:px-24 ${i === index ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"}`}>
                            {/* un seul titre principal par page : les autres diapositives utilisent un paragraphe */}
              {(() => { const T = i === 0 ? "h1" : "p"; return (
              <T className="max-w-xl text-balance font-display text-[1.35rem] font-extrabold leading-[1.2] text-white drop-shadow min-[390px]:text-[1.45rem] sm:text-4xl sm:leading-tight lg:text-5xl">
                {s.before}
                <span className="whitespace-nowrap rounded-md bg-solima-red px-2 pb-0.5 [box-decoration-break:clone]">{s.highlight}</span>
              </T>); })()}
              <p className="mt-2 max-w-md text-sm font-medium leading-relaxed text-white/90 sm:mt-4 sm:text-lg">{s.subtitle}</p>
              <div className="mt-4 flex flex-wrap gap-2 sm:mt-6 sm:gap-2.5">
                <Link href="/don" tabIndex={i === index ? 0 : -1} className="btn-primary min-h-10 rounded-full px-4 py-2 shadow-lg shadow-red-950/30 sm:min-h-12 sm:px-6">
                  <Icon name="heart" className="h-4 w-4 fill-white" /> Faire un don
                </Link>
                <Link href="/actions" tabIndex={i === index ? 0 : -1} className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-white/15 px-4 text-sm sm:min-h-12 sm:gap-2 sm:px-6 font-semibold text-white ring-1 ring-white/30 backdrop-blur-sm transition hover:bg-white/25 active:scale-[.98]">
                  Nos actions <Icon name="arrow-right" className="h-4 w-4" />
                </Link>
              </div>

              {s.quote && (
                <figure className="mt-7 hidden max-w-md items-start gap-3 rounded-2xl bg-slate-950/70 px-5 py-3.5 backdrop-blur-sm sm:flex">
                  <span aria-hidden="true" className="font-display text-4xl font-black leading-none text-white">“</span>
                  <blockquote>
                    <p className="text-sm italic text-white">« {s.quote.text} »</p>
                    <figcaption className="mt-0.5 text-xs text-slate-200">— {s.quote.author}</figcaption>
                  </blockquote>
                </figure>
              )}
            </div>
          </div>
        ))}

        {embed || videoUrl ? (
          <button
            type="button"
            onClick={() => setVideoOpen(true)}
            aria-label="Lire la vidéo de présentation"
            className="absolute right-3 top-3 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border-[3px] border-white bg-white/15 text-white backdrop-blur-sm transition hover:scale-105 hover:bg-white/30 sm:right-auto sm:top-1/2 sm:h-[72px] sm:w-[72px] sm:-translate-y-1/2 sm:border-4 lg:left-[47%]"
          >
            <Icon name="play" className="ml-0.5 h-5 w-5 sm:ml-1 sm:h-7 sm:w-7" />
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => go(index - 1)}
          aria-label="Diapositive précédente"
          className="absolute left-2.5 top-[calc(25vw-6px)] z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-solima-ink shadow-md ring-1 ring-black/5 backdrop-blur-sm transition hover:bg-white active:scale-90 sm:left-3 sm:top-1/2 sm:h-11 sm:w-11 sm:bg-slate-950/70 sm:text-white sm:shadow-none sm:ring-0 sm:hover:bg-slate-950"
        >
          <Icon name="chevron-left" strokeWidth={2.5} />
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          aria-label="Diapositive suivante"
          className="absolute right-2.5 top-[calc(25vw-6px)] z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-solima-ink shadow-md ring-1 ring-black/5 backdrop-blur-sm transition hover:bg-white active:scale-90 sm:right-3 sm:top-1/2 sm:h-11 sm:w-11 sm:bg-slate-950/70 sm:text-white sm:shadow-none sm:ring-0 sm:hover:bg-slate-950"
        >
          <Icon name="chevron-right" strokeWidth={2.5} />
        </button>

        <div className="absolute bottom-2 left-1/2 z-10 flex -translate-x-1/2 sm:bottom-3" role="tablist" aria-label="Choisir une diapositive">
          {SLIDES.map((s, i) => (
            <button
              key={s.image}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Diapositive ${i + 1}`}
              onClick={() => go(i)}
              className="group inline-flex h-10 items-center px-2.5"
            >
              {/* point visible petit, zone tactile de 40 px */}
              <span className={`block h-2 rounded-full transition-all duration-500 ${i === index ? "w-8 bg-solima-red" : "w-2 bg-white/70 group-hover:bg-white"}`} />
            </button>
          ))}
        </div>
      </div>

      {videoOpen && videoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vidéo de présentation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={(e) => e.target === e.currentTarget && setVideoOpen(false)}
        >
          <div className="w-full max-w-4xl">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setVideoOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-solima-ink"
              >
                <Icon name="close" className="h-4 w-4" /> Fermer
              </button>
            </div>
            <div className="aspect-video overflow-hidden rounded-2xl bg-black">
              {embed ? (
                <iframe
                  src={`${embed}${embed.includes("?") ? "&" : "?"}autoplay=1`}
                  title="Vidéo de présentation SOLIMA"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full"
                />
              ) : (
                <video src={videoUrl} controls autoPlay playsInline className="h-full w-full" />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
