"use client";

import { usePathname } from "next/navigation";

/** Les tableaux de bord sont des écrans plein page : pas d'en-tête ni de pied de page du site public. */
export default function HideOnDashboard({ children }: { children: React.ReactNode }) {
  return usePathname().startsWith("/dashboard") ? null : <>{children}</>;
}
