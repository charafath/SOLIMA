"use client";

import Link from "next/link";
import { useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";
import PageHero from "@/components/PageHero";
import { Icon } from "@/components/icons";

type RegistrationResult = { status: string; message: string };

const EMPTY = { name: "", email: "", phone: "", organization: "", country: "Bénin", motivation: "", password: "", password_confirmation: "" };

/** Candidature partenaire publique : le compte reste suspendu jusqu'à la décision de l'administration ou du DG. */
export default function PartnerForm({ heroImage }: { heroImage: string }) {
  const [form, setForm] = useState(EMPTY);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  function update(field: keyof typeof form, value: string) { setForm((current) => ({ ...current, [field]: value })); }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(null); setLoading(true);
    try {
      await apiFetch<RegistrationResult>("/partner-applications", { method: "POST", body: JSON.stringify({ ...form, consent_given: consent }) });
      setSentTo(form.email); setForm(EMPTY); setConsent(false);
    } catch (err) { setError(errorMessage(err, "Impossible d’enregistrer la demande.")); }
    finally { setLoading(false); }
  }

  return <div className="bg-solima-pearl">
    <PageHero
      eyebrow="Espace partenaires"
      title={<>Devenir <span className="text-red-400">partenaire</span> de SOLIMA</>}
      text="Associations, structures de santé, entreprises : rejoignez nos actions au Bénin."
      image={heroImage}
      chips={[{ icon: "handshake", label: "Partenariat validé par l’équipe" }, { icon: "shield", label: "Données protégées (RGPD)" }]}
    />

    <div className="mx-auto max-w-2xl px-4 py-12">
      {sentTo ? (
        <div role="status" className="rounded-3xl bg-white p-8 text-center shadow-card sm:p-10">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-50 text-amber-600"><Icon name="clock" className="h-8 w-8" /></span>
          <h2 className="mt-4 font-display text-2xl font-extrabold text-solima-ink">Demande en attente de validation</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">
            Merci ! Votre demande a bien été enregistrée. Notre équipe va l’examiner : vous recevrez un e-mail à <strong>{sentTo}</strong> dès qu’une décision sera prise.
            Votre accès à l’espace partenaire sera activé uniquement après validation.
          </p>
          <Link href="/" className="btn-primary mt-6 inline-flex">Retour à l’accueil</Link>
        </div>
      ) : (
        <div className="rounded-3xl bg-white p-6 shadow-card sm:p-9">
          <h2 className="font-display text-2xl font-extrabold text-solima-ink">Votre demande de partenariat</h2>
          <ol className="mt-4 grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
            {["Vous envoyez la demande", "L’équipe l’examine", "Votre accès est activé"].map((s, i) => (
              <li key={s} className="flex items-center gap-2 rounded-xl bg-solima-pearl px-3 py-2"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-solima-red text-xs font-bold text-white">{i + 1}</span>{s}</li>
            ))}
          </ol>
          {error && <div role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          <form onSubmit={submit} className="mt-7 grid gap-4 sm:grid-cols-2">
            <div><label className="label-field" htmlFor="name">Nom et prénom du contact</label><input id="name" className="input-field" required maxLength={120} value={form.name} onChange={(e) => update("name", e.target.value)} /></div>
            <div><label className="label-field" htmlFor="email">E-mail professionnel</label><input id="email" type="email" autoComplete="email" className="input-field" required value={form.email} onChange={(e) => update("email", e.target.value)} /></div>
            <div><label className="label-field" htmlFor="phone">Téléphone</label><input id="phone" className="input-field" value={form.phone} onChange={(e) => update("phone", e.target.value)} /></div>
            <div><label className="label-field" htmlFor="organization">Organisation</label><input id="organization" className="input-field" value={form.organization} onChange={(e) => update("organization", e.target.value)} /></div>
            <div className="sm:col-span-2"><label className="label-field" htmlFor="country">Pays</label><input id="country" className="input-field" required value={form.country} onChange={(e) => update("country", e.target.value)} /></div>
            <div className="sm:col-span-2"><label className="label-field" htmlFor="motivation">Présentez votre organisation et votre motivation</label><textarea id="motivation" className="input-field min-h-28" required maxLength={3000} value={form.motivation} onChange={(e) => update("motivation", e.target.value)} /></div>
            <div><label className="label-field" htmlFor="password">Mot de passe de votre futur espace</label><input id="password" type="password" autoComplete="new-password" minLength={12} className="input-field" required value={form.password} onChange={(e) => update("password", e.target.value)} /><p className="mt-1 text-xs text-slate-500">12 caractères minimum. Utilisable après validation.</p></div>
            <div><label className="label-field" htmlFor="password_confirmation">Confirmer le mot de passe</label><input id="password_confirmation" type="password" autoComplete="new-password" className="input-field" required value={form.password_confirmation} onChange={(e) => update("password_confirmation", e.target.value)} /></div>
            <label className="sm:col-span-2 flex items-start gap-3 text-sm leading-5 text-slate-600"><input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} required /><span>J’accepte que les informations fournies soient utilisées pour l’étude de ma demande de partenariat.</span></label>
            <button type="submit" disabled={loading || !consent} className="btn-primary sm:col-span-2">{loading ? "Envoi de la demande…" : "Envoyer ma demande"}</button>
          </form>
        </div>
      )}
    </div>
  </div>;
}
