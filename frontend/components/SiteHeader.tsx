"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";

type NavItem = { label: string; href: string; children?: { label: string; href: string }[] };

// Toutes les entrées pointent vers des pages existantes du site.
const NAV: NavItem[] = [
  {
    label: "Notre association",
    href: "/transparence",
    children: [
      { label: "Transparence & bilans", href: "/transparence" },
      { label: "Mentions légales", href: "/mentions-legales" },
      { label: "Confidentialité & RGPD", href: "/confidentialite" },
    ],
  },
  {
    label: "Nos actions",
    href: "/actions",
    children: [
      { label: "Soins primaires", href: "/actions" },
      { label: "Rééducation fonctionnelle", href: "/actions" },
      { label: "Inclusion & handicap", href: "/actions" },
    ],
  },
  { label: "Nos missions", href: "/missions", children: [{ label: "Missions au Bénin", href: "/missions" }] },
  {
    label: "Actualités",
    href: "/#actualites",
    children: [
      { label: "Photos & vidéos du terrain", href: "/#actualites" },
      { label: "Dernières nouvelles", href: "/#nouvelles" },
    ],
  },
  {
    label: "Nous soutenir",
    href: "/don",
    children: [
      { label: "Faire un don", href: "/don" },
      { label: "Devenir bénévole", href: "/benevoles" },
      { label: "Devenir partenaire", href: "/devenir-partenaire" },
    ],
  },
  { label: "Contact", href: "/contact" },
];

const SEARCH_INDEX = [
  { title: "Accueil", href: "/", keywords: "solima accueil" },
  { title: "Faire un don", href: "/don", keywords: "don carte mobile money momo mtn moov celtiis soutenir" },
  { title: "Devenir bénévole", href: "/benevoles", keywords: "benevole candidature medecin kine infirmier" },
  { title: "Devenir partenaire", href: "/devenir-partenaire", keywords: "partenaire partenariat association entreprise materiel" },
  { title: "Nos actions", href: "/actions", keywords: "soins primaires reeducation inclusion handicap" },
  { title: "Missions au Bénin", href: "/missions", keywords: "mission parakou benin" },
  { title: "Transparence & bilans", href: "/transparence", keywords: "bilan rapport statuts finances" },
  { title: "Contact & FAQ", href: "/contact", keywords: "contact faq question email" },
  { title: "Mentions légales", href: "/mentions-legales", keywords: "mentions legales" },
  { title: "Confidentialité & RGPD", href: "/confidentialite", keywords: "confidentialite rgpd donnees" },
  { title: "Espace équipe terrain", href: "/terrain", keywords: "terrain pwa equipe connexion login" },
];

const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen]);

  const results = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return SEARCH_INDEX.slice(0, 6);
    return SEARCH_INDEX.filter((p) => normalize(`${p.title} ${p.keywords}`).includes(q));
  }, [query]);

  return (
    <header id="top" className="sticky top-0 z-40 bg-white/95 shadow-[0_1px_0_rgba(15,23,42,0.06)] backdrop-blur-md">
      <div className="mx-auto flex max-w-[88rem] items-center justify-between gap-4 px-4 py-3">
        <Link href="/" aria-label="SOLIMA — Accueil" className="flex shrink-0 items-center gap-3">
          <Image src="/logo.png" alt="Logo SOLIMA" width={52} height={54} priority />
          <span className="leading-tight">
            <span className="block font-display text-xl font-extrabold tracking-tight text-solima-ink sm:text-2xl">SOLIMA</span>
            <span className="hidden text-[11px] font-medium italic text-slate-600 sm:block">
              Solidarité Médicale pour l&apos;Afrique
            </span>
          </span>
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-0.5 min-[1360px]:flex">
          <Link
            href="/"
            className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold transition ${
              pathname === "/" ? "bg-solima-red text-white" : "text-solima-ink hover:bg-solima-pearl"
            }`}
          >
            <Icon name="home" className="h-4 w-4" />
            Accueil
          </Link>

          {NAV.map((item) => {
            const active = pathname === item.href || item.children?.some((c) => c.href === pathname);
            return (
              <div key={item.label} className="group relative">
                <Link
                  href={item.href}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-2.5 text-[13.5px] font-semibold transition hover:text-solima-red ${
                    active ? "text-solima-red" : "text-solima-ink"
                  }`}
                >
                  {item.label}
                  {item.children && <Icon name="chevron-down" className="h-3.5 w-3.5" strokeWidth={2.5} />}
                </Link>
                {item.children && (
                  <div className="invisible absolute left-0 top-full z-50 pt-2 opacity-0 transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    <ul className="min-w-[14rem] rounded-2xl border border-slate-200 bg-white p-2 shadow-soft">
                      {item.children.map((c) => (
                        <li key={c.label}>
                          <Link
                            href={c.href}
                            className="block rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-solima-red"
                          >
                            {c.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Rechercher sur le site"
            aria-expanded={searchOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-solima-ink transition hover:bg-solima-pearl"
          >
            <Icon name="search" />
          </button>
          <Link
            href="/don"
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-solima-red px-4 py-2.5 text-sm font-bold sm:px-5 text-white shadow-sm transition hover:bg-solima-redDark"
          >
            <Icon name="heart" className="hidden h-4 w-4 fill-white sm:block" />
            <span className="sm:hidden">Don</span>
            <span className="hidden sm:inline">Faire un don</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-solima-ink hover:bg-solima-pearl min-[1360px]:hidden"
          >
            <Icon name={mobileOpen ? "close" : "menu"} />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-4">
          <div className="mx-auto max-w-xl">
            <label htmlFor="site-search" className="sr-only">
              Rechercher
            </label>
            <input
              id="site-search"
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher : don, bénévole, mission…"
              className="input-field"
            />
            <ul className="mt-3 space-y-1">
              {results.length === 0 && <li className="px-2 py-2 text-sm text-slate-500">Aucune page trouvée.</li>}
              {results.map((r) => (
                <li key={r.href}>
                  <Link href={r.href} className="block rounded-xl px-3 py-2 text-sm font-medium text-solima-ink hover:bg-red-50 hover:text-solima-red">
                    {r.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {mobileOpen && (
        <nav aria-label="Navigation mobile" className="max-h-[80vh] overflow-y-auto border-t border-slate-100 bg-white px-4 py-4 min-[1360px]:hidden">
          <ul className="space-y-1 text-sm font-semibold">
            <li>
              <Link href="/" className="block rounded-xl bg-solima-red px-3.5 py-2.5 text-white">
                Accueil
              </Link>
            </li>
            {NAV.map((item) => (
              <li key={item.label}>
                <Link href={item.href} className="block rounded-xl px-3.5 py-2.5 text-solima-ink hover:bg-solima-pearl">
                  {item.label}
                </Link>
                {item.children && item.children.length > 1 && (
                  <ul className="mb-1 ml-4 border-l border-slate-200 pl-3">
                    {item.children.map((c) => (
                      <li key={c.label}>
                        <Link href={c.href} className="block rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-600 hover:text-solima-red">
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
