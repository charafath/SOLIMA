"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch } from "@/lib/api";

type RegistrationResult = { status: string; message: string };

export default function PartnerRegistrationPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", organization: "", country: "Bénin", motivation: "", password: "", password_confirmation: "" });
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function update(field: keyof typeof form, value: string) { setForm((current) => ({ ...current, [field]: value })); }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(null); setSuccess(null); setLoading(true);
    try {
      const result = await apiFetch<RegistrationResult>("/partner-applications", { method: "POST", body: JSON.stringify({ ...form, consent_given: consent }) });
      setSuccess(result.message); setForm({ name: "", email: "", phone: "", organization: "", country: "Bénin", motivation: "", password: "", password_confirmation: "" }); setConsent(false);
      window.setTimeout(() => router.push("/login"), 3500);
    } catch (err) { setError(err instanceof Error ? err.message : "Impossible d’enregistrer la demande."); }
    finally { setLoading(false); }
  }

  return <div className="bg-solima-pearl px-4 py-12"><div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-card sm:p-9">
    <Link href="/login" className="text-sm font-semibold text-solima-red hover:underline">← Retour à la connexion</Link>
    <p className="mt-6 text-xs font-bold uppercase tracking-[.18em] text-solima-red">Espace partenaires</p><h1 className="mt-2 text-3xl font-extrabold text-solima-ink">Demande d’adhésion partenaire</h1>
    <p className="mt-3 text-sm leading-6 text-slate-600">Votre compte sera créé en accès suspendu. L’équipe administrative étudiera votre demande et activera votre accès après validation. Cette inscription ne permet pas de choisir un rôle institutionnel.</p>
    {error && <div role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {success && <div role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{success}</div>}
    <form onSubmit={submit} className="mt-7 grid gap-4 sm:grid-cols-2">
      <div><label className="label-field" htmlFor="name">Nom et prénom du contact</label><input id="name" className="input-field" required maxLength={120} value={form.name} onChange={(e) => update("name", e.target.value)} /></div>
      <div><label className="label-field" htmlFor="email">E-mail professionnel</label><input id="email" type="email" autoComplete="email" className="input-field" required value={form.email} onChange={(e) => update("email", e.target.value)} /></div>
      <div><label className="label-field" htmlFor="phone">Téléphone</label><input id="phone" className="input-field" value={form.phone} onChange={(e) => update("phone", e.target.value)} /></div>
      <div><label className="label-field" htmlFor="organization">Organisation</label><input id="organization" className="input-field" value={form.organization} onChange={(e) => update("organization", e.target.value)} /></div>
      <div className="sm:col-span-2"><label className="label-field" htmlFor="country">Pays</label><input id="country" className="input-field" required value={form.country} onChange={(e) => update("country", e.target.value)} /></div>
      <div className="sm:col-span-2"><label className="label-field" htmlFor="motivation">Présentez votre organisation et votre motivation</label><textarea id="motivation" className="input-field min-h-28" required maxLength={3000} value={form.motivation} onChange={(e) => update("motivation", e.target.value)} /></div>
      <div><label className="label-field" htmlFor="password">Créer un mot de passe</label><input id="password" type="password" autoComplete="new-password" minLength={12} className="input-field" required value={form.password} onChange={(e) => update("password", e.target.value)} /><p className="mt-1 text-xs text-slate-500">12 caractères minimum.</p></div>
      <div><label className="label-field" htmlFor="password_confirmation">Confirmer le mot de passe</label><input id="password_confirmation" type="password" autoComplete="new-password" className="input-field" required value={form.password_confirmation} onChange={(e) => update("password_confirmation", e.target.value)} /></div>
      <label className="sm:col-span-2 flex items-start gap-3 text-sm leading-5 text-slate-600"><input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /><span>J’accepte que les informations fournies soient utilisées pour l’étude de ma demande de partenariat.</span></label>
      <button type="submit" disabled={loading || !consent || !!success} className="btn-primary sm:col-span-2">{loading ? "Envoi de la demande…" : "Envoyer ma demande"}</button>
    </form>
  </div></div>;
}
