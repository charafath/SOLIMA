"use client";

import Link from "next/link";
import { useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";
import { Icon } from "./icons";

const PRESETS = [5000, 10000, 25000, 50000];
const field = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-solima-red focus:ring-2 focus:ring-red-100";

/** Promesse de don : aucun paiement en ligne, la trésorerie recontacte le donateur pour finaliser. */
export default function PledgeForm() {
  const [amount, setAmount] = useState("10000");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ reference: string; message: string } | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError(null);
    try {
      setDone(await apiFetch<{ reference: string; message: string }>("/donations/pledge", {
        method: "POST",
        body: JSON.stringify({
          amount: Number(amount),
          donor_name: form.get("donor_name"),
          donor_email: form.get("donor_email"),
          donor_phone: form.get("donor_phone") || null,
          consent_given: form.get("consent_given") === "on",
        }),
      }));
    } catch (err) {
      setError(errorMessage(err, "L’envoi a échoué. Réessayez ou contactez-nous."));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div role="status" className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <p className="flex items-center gap-2 font-bold text-emerald-900"><Icon name="check" className="h-5 w-5" strokeWidth={3} /> Promesse de don enregistrée</p>
        <p className="mt-1.5 text-sm text-emerald-800">{done.message}</p>
        <p className="mt-2 text-xs text-emerald-700">Référence : <code className="rounded bg-white px-1.5 py-0.5">{done.reference.slice(0, 8).toUpperCase()}</code></p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <fieldset>
        <legend className="text-sm font-semibold text-slate-700">Montant de votre don (FCFA)</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => setAmount(String(p))} aria-pressed={amount === String(p)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition ${amount === String(p) ? "border-solima-red bg-solima-red text-white shadow-sm" : "border-slate-200 bg-white text-[#0b1730] hover:border-solima-red"}`}>
              {p.toLocaleString("fr-FR")}
            </button>
          ))}
        </div>
        <label className="mt-2 block text-xs text-slate-500">Autre montant
          <input type="number" min={500} step={500} required value={amount} onChange={(e) => setAmount(e.target.value)} className={field} />
        </label>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700">Nom complet<input name="donor_name" required maxLength={120} autoComplete="name" className={field} /></label>
        <label className="text-sm font-semibold text-slate-700">E-mail<input name="donor_email" type="email" required maxLength={160} autoComplete="email" className={field} /></label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">Téléphone <span className="font-normal text-slate-400">(facultatif)</span><input name="donor_phone" type="tel" maxLength={30} autoComplete="tel" className={field} /></label>
      </div>
      <label className="flex items-start gap-2 text-xs leading-5 text-slate-600">
        <input name="consent_given" type="checkbox" required className="mt-0.5 h-4 w-4 accent-solima-red" />
        <span>J’accepte que SOLIMA utilise ces informations pour me recontacter au sujet de mon don (<Link href="/confidentialite" className="underline">confidentialité</Link>).</span>
      </label>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-solima-red px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-solima-redDark disabled:opacity-60 sm:w-auto">
        <Icon name="heart" className="h-4 w-4" /> {busy ? "Envoi…" : "Je fais une promesse de don"}
      </button>
      <p className="text-xs text-slate-500">Aucun paiement n’est demandé sur ce site : notre trésorerie vous recontacte pour finaliser votre don (virement, Mobile Money ou remise en main propre).</p>
    </form>
  );
}
