"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";

type Donation = { id: number; reference: string; provider: string; amount: number; status: string; donor_name: string | null; donor_email: string | null; donor_phone: string | null; created_at: string; paid_at: string | null };

const STATUS: Record<string, { label: string; cls: string }> = {
  pledged: { label: "Promesse", cls: "bg-amber-50 text-amber-700" },
  pending: { label: "Paiement en cours", cls: "bg-blue-50 text-blue-700" },
  approved: { label: "Reçu", cls: "bg-emerald-50 text-emerald-700" },
  canceled: { label: "Annulé", cls: "bg-slate-100 text-slate-500" },
  declined: { label: "Refusé", cls: "bg-slate-100 text-slate-500" },
};

/** Suivi des dons : la trésorerie confirme une promesse quand les fonds sont reçus, ou l'annule. */
export default function PledgeManager({ onChange }: { onChange?: () => void }) {
  const [rows, setRows] = useState<Donation[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setRows((await apiFetch<{ data: Donation[] }>("/donations")).data ?? []); }
    catch (err) { setMessage({ ok: false, text: errorMessage(err, "Chargement des dons impossible.") }); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function settle(d: Donation, status: "approved" | "canceled") {
    if (status === "canceled" && !confirm(`Annuler la promesse de ${d.donor_name ?? "ce donateur"} ?`)) return;
    setBusy(true); setMessage(null);
    try {
      await apiFetch(`/donations/${d.id}/settle`, { method: "PATCH", body: JSON.stringify({ status }) });
      setMessage({ ok: true, text: status === "approved" ? "Don marqué comme reçu." : "Promesse annulée." });
      await load(); onChange?.();
    } catch (err) { setMessage({ ok: false, text: errorMessage(err, "L’opération a échoué.") }); }
    finally { setBusy(false); }
  }

  const waiting = rows.filter((d) => d.status === "pledged").length;

  return <section id="dons" className="mt-5 scroll-mt-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-extrabold text-[#081226]">Promesses et dons</h2><p className="mt-1 text-sm text-slate-500">Confirmez une promesse quand les fonds sont reçus (virement, Mobile Money, espèces).</p></div>
      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">{waiting} à traiter</span>
    </div>
    {message && <p role={message.ok ? "status" : "alert"} className={`mt-4 rounded-xl border p-3 text-sm ${message.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}>{message.text}</p>}
    <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm">
      <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500"><th className="py-3 pr-4">Donateur</th><th className="py-3 pr-4">Montant</th><th className="py-3 pr-4">Date</th><th className="py-3 pr-4">Statut</th><th className="py-3">Action</th></tr></thead>
      <tbody>
        {rows.map((d) => <tr key={d.id} className="border-b border-slate-50 align-top">
          <td className="py-3 pr-4"><p className="font-semibold text-slate-800">{d.donor_name ?? "—"}</p><p className="text-xs text-slate-500">{d.donor_email}{d.donor_phone ? ` · ${d.donor_phone}` : ""}</p></td>
          <td className="py-3 pr-4 font-bold text-slate-800">{d.amount.toLocaleString("fr-FR")} FCFA</td>
          <td className="py-3 pr-4 text-slate-600">{new Date(d.created_at).toLocaleDateString("fr-FR")}</td>
          <td className="py-3 pr-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${(STATUS[d.status] ?? STATUS.pending).cls}`}>{(STATUS[d.status] ?? { label: d.status }).label}</span></td>
          <td className="py-3">{d.status === "pledged" ? <div className="flex gap-2"><button disabled={busy} onClick={() => void settle(d, "approved")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60">Fonds reçus</button><button disabled={busy} onClick={() => void settle(d, "canceled")} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 disabled:opacity-60">Annuler</button></div> : <span className="text-xs text-slate-400">—</span>}</td>
        </tr>)}
        {!rows.length && <tr><td colSpan={5} className="py-8 text-center text-slate-500">Aucun don enregistré pour le moment.</td></tr>}
      </tbody>
    </table></div>
  </section>;
}
