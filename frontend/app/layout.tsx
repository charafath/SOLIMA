import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import HideOnDashboard from "@/components/HideOnDashboard";
import MobileTabBar from "@/components/MobileTabBar";
import { DEMO_ENABLED } from "@/lib/demo-content";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["500", "600", "700", "800"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "SOLIMA — Solidarité Médicale pour l'Afrique",
    template: "%s | SOLIMA",
  },
  description:
    "Association humanitaire et médicale (France & Bénin) : soins primaires, rééducation fonctionnelle et inclusion des personnes en situation de handicap, notamment à Parakou.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#c81e1e",
  // la barre du bas tient compte de la zone de l'indicateur d'accueil des iPhone
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${jakarta.variable} ${inter.variable}`}>
      <body className="flex min-h-screen flex-col font-sans">
        <HideOnDashboard><SiteHeader /></HideOnDashboard>
        <main className="flex-1">{children}</main>
        <HideOnDashboard><SiteFooter /><MobileTabBar /></HideOnDashboard>
        {DEMO_ENABLED && <p className="pointer-events-none fixed bottom-20 left-3 z-50 lg:bottom-3 rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-amber-950 shadow-lg">Mode démonstration : contenus simulés</p>}
      </body>
    </html>
  );
}
