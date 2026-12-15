"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "../icons";
import { getEmbedVideoUrl } from "../ActionMediaFeed";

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

export default function HeroCarousel({ videoUrl }: { videoUrl?: string | null }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);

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
    <section aria-roledescription="carrousel" aria-label="À la une" className="mx-auto max-w-7xl px-4 pt-5">
      <div
        className="relative h-[470px] overflow-hidden rounded-3xl bg-slate-900 sm:h-[480px] lg:h-[520px]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        {SLIDES.map((s, i) => (
          <div
            key={s.image}
            aria-hidden={i !== index}
            className={`absolute inset-0 transition-opacity duration-700 ${i === index ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            <Image
              src={s.image}
              alt=""
              fill
              priority={i === 0}
              sizes="(min-width: 1280px) 1280px, 100vw"
              className={`object-cover object-[70%_center] ${i === index ? "animate-kenburns" : ""}`}
            />
            {/* voile sombre à gauche pour la lisibilité du texte */}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-900/45 to-transparent sm:via-slate-900/35" />
            {/* virgule rouge décorative en bas à gauche */}
            <div
              className="absolute bottom-0 left-0 h-40 w-2/5 bg-solima-red"
              style={{ clipPath: "polygon(0 45%, 100% 100%, 0 100%)" }}
              aria-hidden="true"
            />

            <div className={`absolute inset-0 flex flex-col justify-center px-6 pb-16 pt-6 transition-all delay-200 duration-700 sm:px-16 lg:px-24 ${i === index ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"}`}>
              <h1 className="max-w-xl font-display text-3xl font-extrabold leading-tight text-white drop-shadow sm:text-4xl lg:text-5xl">
                {s.before}
                <span className="whitespace-nowrap rounded-md bg-solima-red px-2 pb-0.5">{s.highlight}</span>
              </h1>
              <p className="mt-4 max-w-md text-base font-medium text-white/95 sm:text-lg">{s.subtitle}</p>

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
            className="absolute bottom-16 right-6 z-10 inline-flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/15 text-white backdrop-blur-sm transition hover:scale-105 hover:bg-white/30 sm:bottom-auto sm:right-auto sm:top-1/2 sm:h-[72px] sm:w-[72px] sm:-translate-y-1/2 lg:left-[47%]"
          >
            <Icon name="play" className="ml-1 h-7 w-7" />
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => go(index - 1)}
          aria-label="Diapositive précédente"
          className="absolute left-3 top-1/2 z-10 hidden h-11 sm:inline-flex w-11 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/70 text-white transition hover:bg-slate-950"
        >
          <Icon name="chevron-left" strokeWidth={2.5} />
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          aria-label="Diapositive suivante"
          className="absolute right-3 top-1/2 z-10 hidden h-11 sm:inline-flex w-11 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/70 text-white transition hover:bg-slate-950"
        >
          <Icon name="chevron-right" strokeWidth={2.5} />
        </button>

        <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 gap-2" role="tablist" aria-label="Choisir une diapositive">
          {SLIDES.map((s, i) => (
            <button
              key={s.image}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Diapositive ${i + 1}`}
              onClick={() => go(i)}
              className={`h-2.5 rounded-full transition-all ${i === index ? "w-6 bg-solima-red" : "w-2.5 bg-white/90 hover:bg-white"}`}
            />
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
