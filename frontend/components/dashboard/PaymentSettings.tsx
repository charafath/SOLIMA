"use client";

import { useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";

type Method = { operator: string; label: string; enabled: boolean; number: string | null; holder: string | null; instructions: string | null; ussd_template: string };
const field = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-solima-red focus:ring-2 focus:ring-red-100";

/** Paramètres → Paiement Mobile Money : numéros officiels SOLIMA, titulaires, instructions et code USSD par opérateur. */
export default function PaymentSettings() {
  const [methods, setMethods] = useState<Method[]>([]);
  const [message, setMessage] = useState<Record<string, { ok: boolean; text: string }>>({});

  useEffect(() => {
    apiFetch<Method[]>("/admin/payment-methods").then(setMethods)
      .catch((err) => setMessage({ _: { ok: false, text: errorMessage(err, "Impossible de lire les moyens de paiement.") } }));
  }, []);

  const patch = (op: string, values: Partial<Method>) => setMethods((all) => all.map((m) => (m.operator === op ? { ...m, ...values } : m)));

  async function save(m: Method) {
    try {
      const r = await apiFetch<{ message: string }>(`/admin/payment-methods/${m.operator}`, {
        method: "PUT",
        body: JSON.stringify({ enabled: m.enabled, number: m.number || null, holder: m.holder || null, instructions: m.instructions || null, ussd_template: m.ussd_template }),
      });
      setMessage((all) => ({ ...all, [m.operator]: { ok: true, text: r.message } }));
    } catch (err) {
      setMessage((all) => ({ ...all, [m.operator]: { ok: false, text: errorMessage(err, "Enregistrement impossible.") } }));
    }
  }

  return (
    <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-solima-red">Paramètres</p>
      <h2 className="mt-1 text-xl font-black text-[#0b1730]">Paiement Mobile Money</h2>
      <p className="mt-1 text-sm text-slate-500">
        Un opérateur activé est proposé dans le formulaire de don. Le donateur paie depuis son téléphone et confirme avec son code secret ; la trésorerie valide ensuite le don à réception. Dans le code USSD, <code>{"{numero}"}</code> et <code>{"{montant}"}</code> sont remplacés automatiquement.
      </p>
      {message._ && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{message._.text}</p>}
      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {methods.map((m) => (
          <form key={m.operator} data-operator={m.operator} onSubmit={(e) => { e.preventDefault(); void save(m); }} className="rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-[#0b1730]">{m.label}</h3>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input type="checkbox" checked={m.enabled} onChange={(e) => patch(m.operator, { enabled: e.target.checked })} className="h-4 w-4 accent-solima-red" />
                {m.enabled ? "Activé" : "Désactivé"}
              </label>
            </div>
            <label className="mt-3 block text-xs font-semibold text-slate-600">Numéro officiel SOLIMA
              <input type="tel" value={m.number ?? ""} onChange={(e) => patch(m.operator, { number: e.target.value })} placeholder="01 XX XX XX XX" className={field} /></label>
            <label className="mt-3 block text-xs font-semibold text-slate-600">Nom du titulaire
              <input value={m.holder ?? ""} maxLength={120} onChange={(e) => patch(m.operator, { holder: e.target.value })} className={field} /></label>
            <label className="mt-3 block text-xs font-semibold text-slate-600">Instructions au donateur
              <textarea rows={3} maxLength={1000} value={m.instructions ?? ""} onChange={(e) => patch(m.operator, { instructions: e.target.value })} className={field} /></label>
            <label className="mt-3 block text-xs font-semibold text-slate-600">Code USSD
              <input value={m.ussd_template} maxLength={80} onChange={(e) => patch(m.operator, { ussd_template: e.target.value })} className={`${field} font-mono`} /></label>
            <button className="mt-4 w-full rounded-xl bg-solima-red px-4 py-2.5 text-sm font-bold text-white hover:bg-solima-redDark">Enregistrer</button>
            {message[m.operator] && <p role="status" className={`mt-2 text-sm ${message[m.operator].ok ? "text-emerald-700" : "text-red-700"}`}>{message[m.operator].text}</p>}
          </form>
        ))}
      </div>
    </section>
  );
}
