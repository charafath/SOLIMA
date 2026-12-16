"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { apiFetch, dashboardPathForRoles, type AuthUser } from "@/lib/api";
import AdminUserManager from "@/components/dashboard/AdminUserManager";
import ContentManager from "@/components/dashboard/ContentManager";
import PledgeManager from "@/components/dashboard/PledgeManager";
import MailDiagnostic from "@/components/dashboard/MailDiagnostic";
import PaymentSettings from "@/components/dashboard/PaymentSettings";
import VolunteerManager from "@/components/dashboard/VolunteerManager";
import MediaManager from "@/components/dashboard/MediaManager";
import SlotManager from "@/components/dashboard/SlotManager";
import CommentModeration from "@/components/dashboard/CommentModeration";
import ReportsPanel from "@/components/dashboard/ReportsPanel";
import { Icon, type IconName } from "@/components/icons";

type Mission = { id: number; title: string; location: string; status: string; starts_on: string };
type PartnerApplication = { id: number; full_name: string; email: string; country: string | null; status: string; created_at: string };
type Summary = { user: AuthUser; stats: { missions_total: number; missions_active: number; beneficiaries_total: number; donations_paid: number | null; donations_pending: number | null; partner_applications_pending: number | null; volunteer_applications_pending: number | null }; missions_by_status?: Record<string, number>; recent_missions: Mission[]; recent_partner_applications: PartnerApplication[] };
type NavItem = { label: string; href: string; icon: IconName };

const DASH: NavItem = { label: "Tableau de bord", href: "#vue", icon: "grid" };
const PARTNERS: NavItem = { label: "Demandes partenaires", href: "#partenaires", icon: "handshake" };
/** Rôles qui examinent et décident des candidatures partenaires. */
const REVIEWERS = ["admin", "dg"];
const MISSIONS: NavItem = { label: "Missions", href: "#missions", icon: "globe" };
const CONTENT: NavItem = { label: "Contenus", href: "#contenu", icon: "file" };
const MEDIA: NavItem = { label: "Photos & vidéos", href: "#medias", icon: "play" };
const SLOTS_NAV: NavItem = { label: "Emplacements", href: "#emplacements", icon: "grid" };
const COMMENTS: NavItem = { label: "Commentaires", href: "#commentaires", icon: "mail" };
const DOCS: NavItem = { label: "Documents", href: "/transparence", icon: "file" };
const REPORTS: NavItem = { label: "Rapports & exports", href: "#rapports", icon: "chart" };

const ROLE_INFO: Record<string, { label: string; description: string; nav: NavItem[] }> = {
  admin: { label: "Administrateur", description: "Pilotage des accès, des demandes partenaires et de l’activité de SOLIMA.", nav: [DASH, PARTNERS, { label: "Utilisateurs", href: "#comptes", icon: "users" }, { label: "Dons", href: "#dons", icon: "wallet" }, { label: "Bénévoles", href: "#benevoles", icon: "stethoscope" }, CONTENT, MEDIA, SLOTS_NAV, COMMENTS, MISSIONS, REPORTS, { label: "E-mails", href: "#emails", icon: "mail" }, { label: "Paramètres", href: "#parametres", icon: "wallet" }] },
  dg: { label: "Directeur Général", description: "Supervision des missions et des résultats, validation des demandes partenaires.", nav: [DASH, PARTNERS, MISSIONS, DOCS] },
  tresoriere: { label: "Trésorière", description: "Suivi des dons enregistrés et de la situation financière disponible.", nav: [DASH, { label: "Dons", href: "#dons", icon: "wallet" }, MISSIONS, REPORTS, DOCS] },
  secretaire: { label: "Secrétaire", description: "Suivi des missions, des contenus publiés et des documents de l’association.", nav: [DASH, CONTENT, MEDIA, SLOTS_NAV, COMMENTS, MISSIONS] },
  partenaire: { label: "Partenaire", description: "Accès aux informations et aux missions partagées avec les partenaires validés.", nav: [DASH, MISSIONS, DOCS] },
};

const TONES = { ink: "bg-[#0b1730]", blue: "bg-blue-600", red: "bg-solima-red", green: "bg-emerald-600" } as const;
const MISSION_STATUS = [
  { key: "planned", label: "Planifiées", color: "#2563eb" },
  { key: "ongoing", label: "En cours", color: "#f59e0b" },
  { key: "done", label: "Terminées", color: "#16a34a" },
];
const panel = "rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6";

function initials(name?: string) {
  return (name ?? "").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "S";
}

/** Anneau de répartition (conic-gradient) : chiffres réels uniquement, gris si aucune mission. */
function MissionsRing({ counts }: { counts: Record<string, number> }) {
  const total = MISSION_STATUS.reduce((sum, s) => sum + (counts[s.key] ?? 0), 0);
  let start = 0;
  const stops = MISSION_STATUS.map((s) => {
    const end = start + ((counts[s.key] ?? 0) / (total || 1)) * 360;
    const stop = `${s.color} ${start}deg ${end}deg`;
    start = end;
    return stop;
  });
  return <div className="flex flex-wrap items-center gap-6">
    <div className="grid h-36 w-36 shrink-0 place-items-center rounded-full" style={{ background: total ? `conic-gradient(${stops.join(", ")})` : "#e2e8f0" }}>
      <div className="grid h-24 w-24 place-items-center rounded-full bg-white text-center"><div><p className="text-2xl font-extrabold text-[#081226]">{total}</p><p className="text-xs text-slate-500">total</p></div></div>
    </div>
    <ul className="min-w-[140px] flex-1 space-y-3 text-sm">
      {MISSION_STATUS.map((s) => <li key={s.key} className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />{s.label}</span>
        <span className="font-bold text-slate-800">{total ? Math.round(((counts[s.key] ?? 0) / total) * 100) : 0}%</span>
      </li>)}
    </ul>
  </div>;
}

export default function RoleDashboard({ role }: { role: keyof typeof ROLE_INFO }) {
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [applications, setApplications] = useState<PartnerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState(0);
  const info = ROLE_INFO[role];

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<Summary>("/dashboard/summary");
      const destination = dashboardPathForRoles(data.user.roles);
      if (destination !== `/dashboard/${role}`) { router.replace(destination); return; }
      setSummary(data);
      if (REVIEWERS.includes(role)) {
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
  const fcfa = (n: number | null | undefined) => n == null ? "—" : `${Number(n).toLocaleString("fr-FR")} FCFA`;
  const cards: { label: string; value: string | number; hint: string; icon: IconName; tone: keyof typeof TONES; visible: boolean }[] = [
    { label: "Missions", value: stats?.missions_total ?? 0, hint: `${stats?.missions_active ?? 0} en cours`, icon: "globe", tone: "ink", visible: true },
    { label: "Bénéficiaires", value: stats?.beneficiaries_total ?? 0, hint: "Dossiers enregistrés", icon: "users", tone: "blue", visible: role !== "tresoriere" },
    { label: "Dons confirmés", value: fcfa(stats?.donations_paid), hint: "Somme des dons approuvés", icon: "wallet", tone: "green", visible: ["admin", "dg", "tresoriere"].includes(role) },
    { label: "Demandes partenaires", value: stats?.partner_applications_pending ?? "—", hint: "En attente de décision", icon: "handshake", tone: "red", visible: REVIEWERS.includes(role) },
    { label: "Dons à traiter", value: stats?.donations_pending ?? "—", hint: "Promesses non confirmées", icon: "calendar", tone: "red", visible: role === "tresoriere" },
  ];

  return <div className="min-h-screen bg-[#eef1f6] lg:flex">
    <aside className={`${menuOpen ? "flex" : "hidden"} relative w-full shrink-0 flex-col overflow-hidden bg-gradient-to-b from-[#0b1730] to-[#111c34] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64`}>
      <Link href="/" className="mx-5 mt-5 block rounded-2xl bg-white p-3 shadow-lg" aria-label="SOLIMA – site public">
        <Image src="/logo.png" alt="SOLIMA" width={96} height={96} className="mx-auto h-20 w-auto" priority />
      </Link>
      <nav className="mt-6 flex-1 space-y-1 px-4">
        {info.nav.map((item, index) => {
          const external = item.href.startsWith("/");
          const cls = `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition ${index === active ? "bg-solima-red font-semibold text-white shadow-md shadow-red-900/30" : "text-slate-300 hover:bg-white/5 hover:text-white"}`;
          return external
            ? <Link key={item.label} href={item.href} className={cls}><Icon name={item.icon} className="h-[18px] w-[18px]" />{item.label}</Link>
            : <a key={item.label} href={item.href} onClick={() => { setActive(index); setMenuOpen(false); }} className={cls}><Icon name={item.icon} className="h-[18px] w-[18px]" />{item.label}</a>;
        })}
        <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm text-slate-300 hover:bg-white/5 hover:text-white"><Icon name="logout" className="h-[18px] w-[18px]" />Déconnexion</button>
      </nav>
      <div className="relative mt-8 rounded-tr-[56px] bg-gradient-to-br from-solima-red to-[#7f1010] px-6 pb-7 pt-8">
        <Icon name="heart" className="h-5 w-5 text-white/80" />
        <p className="mt-2 text-sm font-semibold leading-5">Ensemble pour une<br />Afrique en santé</p>
      </div>
    </aside>

    <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header id="vue" className="flex scroll-mt-4 items-center justify-between gap-4 rounded-2xl bg-white px-5 py-4 shadow-sm">
          <div className="flex items-center gap-3">
            <button onClick={() => setMenuOpen(!menuOpen)} className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100 lg:hidden" aria-label="Menu" aria-expanded={menuOpen}><Icon name={menuOpen ? "close" : "menu"} /></button>
            <h1 className="text-lg font-extrabold text-[#081226] sm:text-xl">Tableau de bord <span className="text-solima-red underline decoration-2 underline-offset-4">{info.label}</span></h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-solima-red text-sm font-bold text-white">{initials(summary?.user.name)}</span>
            <div className="hidden text-right sm:block"><p className="text-sm font-bold text-slate-800">{summary?.user.name ?? "Chargement…"}</p><p className="text-xs text-slate-500">{info.label}</p></div>
          </div>
        </header>
        <p className="mt-4 text-sm text-slate-600">{info.description}</p>

        {error && <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {notice && <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.filter((card) => card.visible).map((card) => <section key={card.label} className="flex items-center gap-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white ${TONES[card.tone]}`}><Icon name={card.icon} className="h-7 w-7" /></span>
            <div className="min-w-0"><p className="truncate text-2xl font-extrabold text-[#081226]">{loading ? "…" : card.value}</p><p className="text-sm font-medium text-slate-600">{card.label}</p><p className="text-xs text-slate-400">{card.hint}</p></div>
          </section>)}
        </div>

        <div id="missions" className="mt-5 grid scroll-mt-4 gap-5 lg:grid-cols-5">
          <section className={`${panel} lg:col-span-2`}>
            <h2 className="text-lg font-extrabold text-[#081226]">Missions par statut</h2>
            <div className="mt-5"><MissionsRing counts={summary?.missions_by_status ?? {}} /></div>
          </section>
          <section className={`${panel} lg:col-span-3`}>
            <h2 className="text-lg font-extrabold text-[#081226]">Missions récentes</h2>
            <ul className="mt-4 divide-y divide-slate-100">
              {summary?.recent_missions.map((mission) => <li key={mission.id} className="flex items-center gap-4 py-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-solima-red"><Icon name="pin" className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1"><p className="truncate font-semibold text-slate-800">{mission.title}</p><p className="text-xs text-slate-500">{mission.location} · {new Date(mission.starts_on).toLocaleDateString("fr-FR")}</p></div>
                <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{mission.status === "ongoing" ? "En cours" : mission.status === "done" ? "Terminée" : "Planifiée"}</span>
              </li>)}
              {!summary?.recent_missions.length && <li className="py-5 text-sm text-slate-500">Aucune mission disponible.</li>}
            </ul>
          </section>
        </div>

        {REVIEWERS.includes(role) && <section id="partenaires" className={`${panel} mt-5 scroll-mt-4`}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold text-[#081226]">Demandes de partenariat</h2><p className="mt-1 text-sm text-slate-500">Les comptes restent désactivés jusqu’à validation administrative.</p></div><span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-solima-red">{applications.filter((item) => item.status === "received").length} en attente</span></div><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500"><th className="py-3 pr-4">Organisation / contact</th><th className="py-3 pr-4">E-mail</th><th className="py-3 pr-4">Pays</th><th className="py-3 pr-4">Statut</th><th className="py-3">Décision</th></tr></thead><tbody>{applications.map((item) => <tr key={item.id} className="border-b border-slate-50"><td className="py-3 pr-4 font-semibold text-slate-800">{item.full_name}</td><td className="py-3 pr-4 text-slate-600">{item.email}</td><td className="py-3 pr-4 text-slate-600">{item.country ?? "—"}</td><td className="py-3 pr-4"><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">{item.status === "received" ? "En attente" : item.status}</span></td><td className="py-3">{item.status === "received" ? <div className="flex gap-2"><button onClick={() => void moderate(item.id, "accepted")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">Valider</button><button onClick={() => void moderate(item.id, "rejected")} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600">Refuser</button></div> : <span className="text-xs text-slate-400">Traité</span>}</td></tr>)}{!applications.length && <tr><td colSpan={5} className="py-8 text-center text-slate-500">Aucune demande partenaire enregistrée.</td></tr>}</tbody></table></div></section>}
        {(role === "admin" || role === "tresoriere") && <PledgeManager onChange={() => void load()} />}
        {role === "admin" && <div id="comptes" className="scroll-mt-4"><AdminUserManager /></div>}
        {role === "admin" && <div id="benevoles" className="scroll-mt-4"><VolunteerManager /></div>}
        {(role === "admin" || role === "secretaire") && <div id="contenu" className="scroll-mt-4"><ContentManager /></div>}
        {(role === "admin" || role === "secretaire") && <div id="medias" className="scroll-mt-4"><MediaManager /></div>}
        {(role === "admin" || role === "secretaire") && <div id="emplacements" className="scroll-mt-4"><SlotManager /></div>}
        {(role === "admin" || role === "secretaire") && <div id="commentaires" className="scroll-mt-4"><CommentModeration /></div>}
        {(role === "admin" || role === "tresoriere") && <div id="rapports" className="scroll-mt-4"><ReportsPanel role={role} /></div>}
        {role === "admin" && <div id="emails" className="scroll-mt-4"><MailDiagnostic /></div>}
        {role === "admin" && <div id="parametres" className="scroll-mt-4"><PaymentSettings /></div>}

        <p className="mt-6 text-xs text-slate-400">Les indicateurs reflètent uniquement les données effectivement enregistrées dans SOLIMA. Les données non disponibles ne sont pas estimées.</p>
      </div>
    </main>
  </div>;
}
