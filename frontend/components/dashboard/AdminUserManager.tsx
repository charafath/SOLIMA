"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";

type CreatedAccount = { user: { id: number; name: string; email: string; role: string }; temporary_password: string; message: string };
const ROLE_LABELS: Record<string, string> = { administrateur: "Administrateur", directeur_general: "Directeur général", tresoriere: "Trésorière", secretaire: "Secrétaire", partenaire: "Partenaire" };

export default function AdminUserManager() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("partenaire");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedAccount | null>(null);
  const [copied, setCopied] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(null); setCreated(null); setCopied(false);
    try {
      const result = await apiFetch<CreatedAccount>("/admin/users", { method: "POST", body: JSON.stringify({ name, email, role }) });
      setCreated(result); setName(""); setEmail(""); setRole("partenaire");
    } catch (err) { setError(err instanceof Error ? err.message : "La création du compte a échoué."); }
    finally { setBusy(false); }
  }

  async function copyPassword() {
    if (!created) return;
    try { await navigator.clipboard.writeText(created.temporary_password); setCopied(true); }
    catch { setError("Copie impossible. Sélectionnez le mot de passe manuellement."); }
  }

  return <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div><p className="text-xs font-bold uppercase tracking-[.16em] text-solima-red">Administration des accès</p><h2 className="mt-2 text-lg font-extrabold text-[#081226]">Créer un compte utilisateur</h2><p className="mt-1 text-sm text-slate-500">Créez un compte administrateur, de direction, de trésorerie, de secrétariat ou partenaire.</p></div>
    <form onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-2">
      <label className="text-sm font-semibold text-slate-700">Nom complet<input required maxLength={120} value={name} onChange={e=>setName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#c81e1e]" placeholder="Nom et prénom" /></label>
      <label className="text-sm font-semibold text-slate-700">Adresse e-mail<input required type="email" maxLength={160} value={email} onChange={e=>setEmail(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#c81e1e]" placeholder="nom@exemple.org" /></label>
      <label className="text-sm font-semibold text-slate-700 md:col-span-2">Type de compte<select value={role} onChange={e=>setRole(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal"><option value="partenaire">Partenaire</option><option value="directeur_general">Directeur général</option><option value="tresoriere">Trésorière</option><option value="secretaire">Secrétaire</option><option value="administrateur">Administrateur (accès complet)</option></select></label>
      <div className="md:col-span-2"><button disabled={busy} className="rounded-xl bg-[#c81e1e] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-red-800 disabled:opacity-60">{busy ? "Création…" : "Créer le compte"}</button><p className="mt-2 text-xs text-slate-500">Mot de passe aléatoire généré côté serveur et affiché une seule fois.</p></div>
    </form>
    {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {created && <div role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="font-bold text-emerald-900">Compte créé : {created.user.name}</p><p className="mt-1 text-sm text-emerald-800">{created.user.email} · {ROLE_LABELS[created.user.role]}</p><p className="mt-3 text-xs font-semibold uppercase tracking-wide text-emerald-800">Mot de passe temporaire — transmission confidentielle</p><div className="mt-2 flex flex-wrap items-center gap-2"><code className="break-all rounded-lg bg-white px-3 py-2 text-sm text-slate-900">{created.temporary_password}</code><button type="button" onClick={()=>void copyPassword()} className="rounded-lg border border-emerald-300 px-3 py-2 text-xs font-bold text-emerald-900">{copied ? "Copié" : "Copier"}</button></div><p className="mt-2 text-xs text-emerald-800">À sa première connexion, la personne devra obligatoirement choisir son propre mot de passe avant d’accéder à son espace.</p></div>}
  </section>;
}
