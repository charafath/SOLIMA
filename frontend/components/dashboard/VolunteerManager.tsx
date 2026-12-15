"use client";

import { useCallback, useEffect, useState } from "react";
import { apiDownload, apiFetch, errorMessage } from "@/lib/api";

type Volunteer = { id: number; type: string; full_name: string; email: string; profession: string; country: string | null; status: string; created_at: string };

const STATUSES = [
  ["received", "Reçue"],
  ["reviewing", "En cours d'étude"],
  ["accepted", "Validée"],
  ["rejected", "Non retenue"],
] as const;

/** Candidatures bénévoles (les demandes partenaires ont leur propre rubrique). */
export default function VolunteerManager() {
  const [rows, setRows] = useState<Volunteer[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const list = await apiFetch<{ data: Volunteer[] }>("/volunteer-applications");
      setRows((list.data ?? []).filter((v) => v.type !== "partner"));
    } catch (err) { setMessage({ ok: false, text: errorMessage(err, "Chargement des candidatures impossible.") }); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function setStatus(id: number, status: string) {
    try {
      await apiFetch(`/volunteer-applications/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      setMessage({ ok: true, text: "Statut mis à jour." });
      await load();
    } catch (err) { setMessage({ ok: false, text: errorMessage(err, "Mise à jour du statut impossible.") }); }
  }

  async function download(id: number, type: "cv" | "diploma") {
    try { await apiDownload(`/volunteer-applications/${id}/documents/${type}`, `${type}-${id}.pdf`); }
    catch (err) { setMessage({ ok: false, text: errorMessage(err, "Téléchargement impossible.") }); }
  }

  const pending = rows.filter((r) => r.status === "received").length;

  return <section className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-extrabold text-[#081226]">Candidatures bénévoles</h2><p className="mt-1 text-sm text-slate-500">Dossiers déposés depuis la page « Devenir bénévole ».</p></div>
      <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-solima-red">{pending} nouvelle{pending > 1 ? "s" : ""}</span>
    </div>
    {message && <p role="status" className={`mt-4 rounded-xl p-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>}
    <div className="mt-5 overflow-x-auto">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500"><th className="py-3 pr-4">Candidat</th><th className="py-3 pr-4">Spécialité</th><th className="py-3 pr-4">Contact</th><th className="py-3 pr-4">Pièces</th><th className="py-3">Statut</th></tr></thead>
        <tbody>
          {rows.map((v) => <tr key={v.id} className="border-b border-slate-50">
            <td className="py-3 pr-4"><p className="font-semibold text-slate-800">{v.full_name}</p><p className="text-xs text-slate-400">{new Date(v.created_at).toLocaleDateString("fr-FR")}{v.country ? ` · ${v.country}` : ""}</p></td>
            <td className="py-3 pr-4 text-slate-600">{v.profession}</td>
            <td className="py-3 pr-4"><a href={`mailto:${v.email}`} className="text-slate-600 hover:text-solima-red">{v.email}</a></td>
            <td className="py-3 pr-4"><div className="flex gap-2">
              <button type="button" onClick={() => void download(v.id, "cv")} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">CV</button>
              <button type="button" onClick={() => void download(v.id, "diploma")} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">Diplôme</button>
            </div></td>
            <td className="py-3">
              <select value={v.status} onChange={(e) => void setStatus(v.id, e.target.value)} aria-label={`Statut de ${v.full_name}`} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold">
                {STATUSES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </td>
          </tr>)}
          {!rows.length && <tr><td colSpan={5} className="py-8 text-center text-slate-500">Aucune candidature bénévole.</td></tr>}
        </tbody>
      </table>
    </div>
  </section>;
}
