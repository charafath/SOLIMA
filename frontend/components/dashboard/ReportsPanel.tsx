"use client";

import { useState } from "react";
import { apiDownload, errorMessage } from "@/lib/api";
import { Icon, type IconName } from "@/components/icons";

type Report = { label: string; hint: string; path: string; file: string; icon: IconName };

/** Exports disponibles selon le rôle ; l'export patients reste réservé au personnel médical (espace terrain). */
const REPORTS: Record<"admin" | "tresoriere", Report[]> = {
  admin: [
    { label: "Bilan d'activité", hint: "PDF · missions, dons, stocks", path: "/reports/pdf/summary", file: "solima-bilan-activite.pdf", icon: "file" },
    { label: "Dons", hint: "CSV · Excel", path: "/reports/csv/donations", file: "solima-dons.csv", icon: "wallet" },
    { label: "Stocks", hint: "CSV · Excel", path: "/reports/csv/stocks", file: "solima-stocks.csv", icon: "package" },
  ],
  tresoriere: [
    { label: "Dons", hint: "CSV · Excel", path: "/reports/csv/donations", file: "solima-dons.csv", icon: "wallet" },
  ],
};

export default function ReportsPanel({ role }: { role: "admin" | "tresoriere" }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function download(r: Report) {
    setBusy(r.path); setError(null);
    try { await apiDownload(r.path, r.file); }
    catch (err) { setError(errorMessage(err, "Téléchargement impossible.")); }
    finally { setBusy(null); }
  }

  return <section className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6">
    <h2 className="text-lg font-extrabold text-[#081226]">Rapports &amp; exports</h2>
    <p className="mt-1 text-sm text-slate-500">Fichiers générés à partir des données enregistrées.</p>
    {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <div className="mt-5 grid gap-3 sm:grid-cols-3">
      {REPORTS[role].map((r) => <button key={r.path} type="button" disabled={busy === r.path} onClick={() => void download(r)} className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left transition hover:border-solima-red hover:bg-red-50/40 disabled:opacity-60">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-50 text-solima-red"><Icon name={r.icon} className="h-5 w-5" /></span>
        <span><span className="block text-sm font-bold text-slate-800">{busy === r.path ? "Téléchargement…" : r.label}</span><span className="block text-xs text-slate-500">{r.hint}</span></span>
      </button>)}
    </div>
  </section>;
}
