"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, dashboardPathForRoles, type AuthUser } from "@/lib/api";

export default function DashboardIndexPage() {
  const router = useRouter();
  useEffect(() => {
    apiFetch<AuthUser>("/auth/me")
      .then((user) => router.replace(dashboardPathForRoles(user.roles)))
      .catch(() => router.replace("/login"));
  }, [router]);
  return <div className="flex min-h-[60vh] items-center justify-center text-sm font-semibold text-slate-500">Ouverture de votre espace SOLIMA…</div>;
}
