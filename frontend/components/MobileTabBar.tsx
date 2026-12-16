"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon, type IconName } from "./icons";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Accueil", icon: "home" },
  { href: "/actions", label: "Actions", icon: "grid" },
  { href: "/don", label: "Faire un don", icon: "heart" },
  { href: "/contact", label: "Contact", icon: "mail" },
];

/** Barre de navigation fixe en bas de l'écran, téléphones et tablettes uniquement. */
export default function MobileTabBar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  // le menu est celui de l'en-tête : on lui demande de s'ouvrir et il nous dit s'il est ouvert
  useEffect(() => {
    const onState = (e: Event) => setMenuOpen((e as CustomEvent<boolean>).detail);
    window.addEventListener("solima:menu-state", onState);
    return () => window.removeEventListener("solima:menu-state", onState);
  }, []);
  return (
    <>
      {/* réserve la place de la barre pour que le bas du pied de page reste visible */}
      <div aria-hidden="true" className="h-[calc(3.5rem+env(safe-area-inset-bottom))] bg-solima-ink md:hidden" />
      <nav aria-label="Navigation rapide" data-tabbar className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_-12px_rgba(15,23,42,0.25)] backdrop-blur-md md:hidden">
        <ul className="mx-auto grid max-w-xl grid-cols-5 notranslate" translate="no">
          {TABS.map((t) => {
            const active = !menuOpen && (t.href === "/" ? pathname === "/" : pathname.startsWith(t.href));
            const don = t.href === "/don";
            return (
              <li key={t.href}>
                <Link
                  href={t.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 whitespace-nowrap text-[10px] font-semibold min-[360px]:text-[11px] transition active:scale-95 ${active ? "text-solima-red" : "text-slate-600"}`}
                >
                  {don ? (
                    <span className="-mt-5 grid h-11 w-11 place-items-center rounded-full bg-solima-red text-white shadow-lg shadow-red-900/30 ring-4 ring-white">
                      <Icon name="heart" className="h-5 w-5 fill-white" />
                    </span>
                  ) : (
                    <Icon name={t.icon} className="h-5 w-5" />
                  )}
                  <span className={don ? "font-bold text-solima-red" : ""}>{t.label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("solima:toggle-menu"))}
              aria-expanded={menuOpen}
              aria-controls="menu-mobile"
              data-tab-menu
              className={`flex min-h-14 w-full flex-col items-center justify-center gap-0.5 whitespace-nowrap text-[10px] font-semibold min-[360px]:text-[11px] transition active:scale-95 ${menuOpen ? "text-solima-red" : "text-slate-600"}`}
            >
              <Icon name={menuOpen ? "close" : "menu"} className="h-5 w-5" />
              {menuOpen ? "Fermer" : "Menu"}
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
