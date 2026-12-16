"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import LanguageMenu from "./LanguageMenu";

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
  const [openSection, setOpenSection] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Le bouton « Menu » de la barre du bas (téléphones) ouvre ce même menu.
  useEffect(() => {
    const toggle = () => { setMobileOpen((v) => !v); setSearchOpen(false); };
    window.addEventListener("solima:toggle-menu", toggle);
    return () => window.removeEventListener("solima:toggle-menu", toggle);
  }, []);
  useEffect(() => { window.dispatchEvent(new CustomEvent("solima:menu-state", { detail: mobileOpen })); }, [mobileOpen]);

  // Menu mobile ouvert : la page derrière ne défile plus, Échap le ferme.
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [mobileOpen]);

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
      <div className="mx-auto flex max-w-[88rem] items-center justify-between gap-2 px-3 py-2 sm:gap-4 sm:px-4 sm:py-3">
        <Link href="/" aria-label="SOLIMA — Accueil" className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Image src="/logo.png" alt="Logo SOLIMA" width={52} height={54} priority className="h-9 w-auto shrink-0 sm:h-[54px]" />
          <span className="leading-tight">
            <span translate="no" className="notranslate block font-display text-lg font-extrabold tracking-tight text-solima-ink sm:text-2xl">SOLIMA</span>
            <span className="hidden text-[11px] font-medium italic text-slate-600 sm:block min-[1200px]:hidden min-[1360px]:block">
              Solidarité Médicale pour l&apos;Afrique
            </span>
          </span>
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-0.5 min-[1200px]:flex">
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

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageMenu />
          <button
            type="button"
            onClick={() => { setSearchOpen((v) => !v); setMobileOpen(false); }}
            aria-label="Rechercher sur le site"
            aria-expanded={searchOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-solima-ink transition hover:bg-solima-pearl active:scale-95"
          >
            <Icon name="search" />
          </button>
          <Link
            href="/don"
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-solima-red px-3.5 text-sm font-bold text-white shadow-md shadow-red-900/20 transition hover:bg-solima-redDark active:scale-95 min-[360px]:px-4 sm:gap-2 sm:px-5"
          >
            <Icon name="heart" className="h-4 w-4 fill-white" />
            <span className="sm:hidden">Don</span>
            <span className="hidden sm:inline">Faire un don</span>
          </Link>
          <button
            type="button"
            onClick={() => { setMobileOpen((v) => !v); setSearchOpen(false); }}
            aria-expanded={mobileOpen}
            aria-controls="menu-mobile"
            aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
            className={`hidden h-10 w-10 items-center justify-center rounded-full border transition active:scale-95 md:inline-flex min-[1200px]:hidden ${mobileOpen ? "border-solima-ink bg-solima-ink text-white" : "border-slate-200 text-solima-ink hover:bg-solima-pearl"}`}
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
        <>
          <div aria-hidden="true" onClick={() => setMobileOpen(false)} className="fixed inset-0 top-16 z-30 animate-fade bg-slate-950/40 sm:top-20 min-[1200px]:hidden" />
          <nav id="menu-mobile" aria-label="Navigation mobile" className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-8rem-env(safe-area-inset-bottom))] md:max-h-[calc(100dvh-4.5rem)] animate-slide-down overflow-y-auto overscroll-contain rounded-b-3xl border-t border-slate-100 bg-white px-3 pb-5 pt-3 shadow-2xl sm:px-4 min-[1200px]:hidden">
            <ul className="mx-auto max-w-2xl space-y-1">
              <li>
                <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-4 text-sm font-semibold ${pathname === "/" ? "bg-red-50 text-solima-red" : "text-solima-ink hover:bg-solima-pearl"}`}>
                  <Icon name="home" className="h-5 w-5" /> Accueil
                </Link>
              </li>
              {NAV.map((item) => {
                const active = pathname === item.href || item.children?.some((c) => c.href === pathname);
                const subs = item.children && item.children.length > 1 ? item.children : null;
                const open = openSection === item.label;
                return (
                  <li key={item.label}>
                    {subs ? (
                      <>
                        <button
                          type="button"
                          onClick={() => setOpenSection(open ? null : item.label)}
                          aria-expanded={open}
                          className={`flex min-h-11 w-full items-center justify-between rounded-xl px-4 text-left text-sm font-semibold transition ${active ? "text-solima-red" : "text-solima-ink"} ${open ? "bg-solima-pearl" : "hover:bg-solima-pearl"}`}
                        >
                          {item.label}
                          <Icon name="chevron-down" className={`h-4 w-4 transition-transform duration-300 ${open ? "rotate-180" : ""}`} strokeWidth={2.5} />
                        </button>
                        <div className={`grid transition-all duration-300 ease-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                          <ul className={`overflow-hidden ${open ? "" : "invisible"}`}>
                            {subs.map((c) => (
                              <li key={c.label}>
                                <Link href={c.href} className="ml-5 flex min-h-11 items-center border-l-2 border-red-100 pl-4 text-sm font-medium text-slate-600 hover:border-solima-red hover:text-solima-red">
                                  {c.label}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </>
                    ) : (
                      <Link href={item.href} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold ${active ? "bg-red-50 text-solima-red" : "text-solima-ink hover:bg-solima-pearl"}`}>
                        {item.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="mx-auto mt-4 grid max-w-2xl gap-2 border-t border-slate-100 pt-4 min-[400px]:grid-cols-2">
              <Link href="/don" className="btn-primary min-h-11 rounded-xl">
                <Icon name="heart" className="h-4 w-4 fill-white" /> Faire un don
              </Link>
              <Link href="/benevoles" className="btn-secondary min-h-11 rounded-xl">
                <Icon name="users" className="h-4 w-4" /> Devenir bénévole
              </Link>
            </div>
          </nav>
        </>
      )}
    </header>
  );
}
