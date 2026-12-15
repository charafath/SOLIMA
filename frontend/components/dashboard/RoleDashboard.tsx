"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, dashboardPathForRoles, type AuthUser } from "@/lib/api";
import AdminUserManager from "@/components/dashboard/AdminUserManager";
import ContentManager from "@/components/dashboard/ContentManager";

type Mission = { id: number; title: string; location: string; status: string; starts_on: string };
type PartnerApplication = { id: number; full_name: string; email: string; country: string | null; status: string; created_at: string };
type Summary = { user: AuthUser; stats: { missions_total: number; missions_active: number; beneficiaries_total: number; donations_paid: number | null; donations_pending: number | null; partner_applications_pending: number | null; volunteer_applications_pending: number | null }; recent_missions: Mission[]; recent_partner_applications: PartnerApplication[] };

const ROLE_INFO: Record<string, { title: string; description: string; nav: string[] }> = {
  admin: { title: "Administration générale", description: "Pilotage des accès, des demandes partenaires et de l’activité de SOLIMA.", nav: ["Vue d’ensemble", "Demandes partenaires", "Comptes et habilitations"] },
  dg: { title: "Direction générale", description: "Suivi stratégique des missions, des résultats et des activités de l’association.", nav: ["Vue d’ensemble", "Missions", "Rapports"] },
  tresoriere: { title: "Trésorerie", description: "Suivi des dons enregistrés et de la situation financière disponible.", nav: ["Vue d’ensemble", "Dons", "Transparence"] },
  secretaire: { title: "Secrétariat général", description: "Suivi des missions, des dossiers et des demandes reçues.", nav: ["Vue d’ensemble", "Missions", "Demandes"] },
  partenaire: { title: "Espace partenaire", description: "Accès aux informations et aux missions partagées avec les partenaires validés.", nav: ["Vue d’ensemble", "Missions", "Documents"] },
};

export default function RoleDashboard({ role }: { role: keyof typeof ROLE_INFO }) {
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [applications, setApplications] = useState<PartnerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const info = ROLE_INFO[role];

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<Summary>("/dashboard/summary");
      const destination = dashboardPathForRoles(data.user.roles);
      if (destination !== `/dashboard/${role}`) { router.replace(destination); return; }
      setSummary(data);
      if (role === "admin") {
        const list = await apiFetch<{ data: PartnerApplication[] }>("/partner-applications");
        setApplications(list.data ?? []);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de charger les données.");
      if (err instanceof Error && /401|403|authentification|unauthor/i.test(err.message)) router.replace("/login");
    } finally { setLoading(false); }
  }, [role, router]);

  useEffect(() => { void load(); }, [load]);

  async function moderate(id: number, status: "accepted" | "rejected") {
    try {
      await apiFetch(`/volunteer-applications/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setNotice(status === "accepted" ? "Demande acceptée : le compte partenaire est maintenant activé." : "Demande refusée.");
      await load();
    } catch (err) { setNotice(err instanceof Error ? err.message : "La mise à jour a échoué."); }
  }

  async function logout() {
    try { await apiFetch("/auth/logout", { method: "POST" }); } finally { router.replace("/login"); }
  }

  const stats = summary?.stats;
  const cards = [
    { label: "Missions enregistrées", value: stats?.missions_total ?? 0, hint: `${stats?.missions_active ?? 0} en cours`, visible: true },
    { label: "Bénéficiaires suivis", value: stats?.beneficiaries_total ?? 0, hint: "Dossiers enregistrés", visible: role !== "tresoriere" },
    { label: "Dons confirmés", value: stats?.donations_paid == null ? "—" : `${Number(stats.donations_paid).toLocaleString("fr-FR")} FCFA`, hint: "Somme des dons approuvés", visible: ["admin", "dg", "tresoriere"].includes(role) },
    { label: "Demandes partenaires", value: stats?.partner_applications_pending ?? "—", hint: "En attente de décision", visible: role === "admin" },
    { label: "Dons en attente", value: stats?.donations_pending ?? "—", hint: "Transactions non confirmées", visible: role === "tresoriere" || role === "admin" },
  ].filter((card) => card.visible);

  return <div className="min-h-screen bg-slate-100 md:flex">
    <aside className="w-full shrink-0 bg-[#081226] text-white md:min-h-screen md:w-64">
      <div className="border-b border-white/10 px-6 py-6"><p className="text-xl font-black tracking-wide">SOLIMA</p><p className="mt-1 text-xs text-slate-400">Solidarité Médicale pour l’Afrique</p></div>
      <div className="px-5 py-5"><p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Espace de travail</p><nav className="mt-3 space-y-1">{info.nav.map((item, index) => <div key={item} className={`rounded-xl px-3 py-2.5 text-sm ${index === 0 ? "bg-white/10 font-semibold text-white" : "text-slate-400"}`}>{item}</div>)}</nav></div>
      <div className="border-t border-white/10 px-5 py-5"><Link href="/" className="block text-sm text-slate-400 hover:text-white">← Site public</Link><button onClick={logout} className="mt-4 w-full rounded-xl border border-white/15 px-3 py-2.5 text-left text-sm text-slate-200 hover:bg-white/10">Déconnexion</button></div>
    </aside>
    <main className="min-w-0 flex-1 px-4 py-7 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-6xl"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-solima-red">Tableau de bord</p><h1 className="mt-2 text-2xl font-extrabold text-[#081226] sm:text-3xl">{info.title}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{info.description}</p></div><div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-right shadow-sm"><p className="text-sm font-bold text-slate-800">{summary?.user.name ?? "Chargement…"}</p><p className="mt-1 text-xs text-slate-500">{summary?.user.email ?? ""}</p></div></div>
        {error && <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}{notice && <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}
        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map((card) => <section key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-medium text-slate-500">{card.label}</p><p className="mt-3 text-2xl font-extrabold text-[#081226]">{loading ? "…" : card.value}</p><p className="mt-1 text-xs text-slate-500">{card.hint}</p></section>)}</div>
        {role === "admin" && <AdminUserManager />}
        {(role === "admin" || role === "secretaire") && <ContentManager />}
        {role === "admin" && <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold text-[#081226]">Demandes de partenariat</h2><p className="mt-1 text-sm text-slate-500">Les comptes restent désactivés jusqu’à validation administrative.</p></div><span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-solima-red">{applications.filter((item) => item.status === "received").length} en attente</span></div><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500"><th className="py-3 pr-4">Organisation / contact</th><th className="py-3 pr-4">E-mail</th><th className="py-3 pr-4">Pays</th><th className="py-3 pr-4">Statut</th><th className="py-3">Décision</th></tr></thead><tbody>{applications.map((item) => <tr key={item.id} className="border-b border-slate-50"><td className="py-3 pr-4 font-semibold text-slate-800">{item.full_name}</td><td className="py-3 pr-4 text-slate-600">{item.email}</td><td className="py-3 pr-4 text-slate-600">{item.country ?? "—"}</td><td className="py-3 pr-4"><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">{item.status === "received" ? "En attente" : item.status}</span></td><td className="py-3">{item.status === "received" ? <div className="flex gap-2"><button onClick={() => void moderate(item.id, "accepted")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">Valider</button><button onClick={() => void moderate(item.id, "rejected")} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600">Refuser</button></div> : <span className="text-xs text-slate-400">Traité</span>}</td></tr>)}{!applications.length && <tr><td colSpan={5} className="py-8 text-center text-slate-500">Aucune demande partenaire enregistrée.</td></tr>}</tbody></table></div></section>}
        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="text-lg font-extrabold text-[#081226]">Missions récentes</h2><div className="mt-4 divide-y divide-slate-100">{summary?.recent_missions.map((mission) => <div key={mission.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold text-slate-800">{mission.title}</p><p className="mt-1 text-xs text-slate-500">{mission.location} · {mission.starts_on}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{mission.status === "ongoing" ? "En cours" : mission.status === "done" ? "Terminée" : "Planifiée"}</span></div>)}{!summary?.recent_missions.length && <p className="py-5 text-sm text-slate-500">Aucune mission disponible.</p>}</div></section>
        <p className="mt-6 text-xs text-slate-400">Les indicateurs reflètent uniquement les données effectivement enregistrées dans SOLIMA. Les données non disponibles ne sont pas estimées.</p>
      </div>
    </main>
  </div>;
}
