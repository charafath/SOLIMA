"use client";

import { useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";

type Pending = { id: number; author_name: string; body: string; created_at: string; post_title: string };

/** Commentaires du public en attente : rien n'apparaît sur le site avant d'être publié ici. */
export default function CommentModeration() {
  const [items, setItems] = useState<Pending[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    apiFetch<Pending[]>("/admin/media-comments").then(setItems)
      .catch((err) => setMessage({ ok: false, text: errorMessage(err, "Chargement des commentaires impossible.") }));
  }, []);

  async function decide(c: Pending, action: "approve" | "delete") {
    if (action === "delete" && !window.confirm(`Supprimer le commentaire de ${c.author_name} ?`)) return;
    try {
      const r = await apiFetch<{ message: string }>(`/admin/media-comments/${c.id}`, { method: "PATCH", body: JSON.stringify({ action }) });
      setItems((all) => all.filter((x) => x.id !== c.id));
      setMessage({ ok: true, text: r.message });
    } catch (err) { setMessage({ ok: false, text: errorMessage(err, "Action impossible.") }); }
  }

  return (
    <section className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-[#081226]">Commentaires du public</h2>
          <p className="mt-1 text-sm text-slate-500">Lisez chaque commentaire avant de le publier sous la photo ou la vidéo. Supprimez les insultes, publicités et informations médicales ou personnelles.</p>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">{items.length} en attente</span>
      </div>
      {message && <p role="status" className={`mt-4 rounded-xl p-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>}
      <ul className="mt-4 space-y-3">
        {items.map((c) => (
          <li key={c.id} data-pending-comment className="rounded-xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">Sur « {c.post_title} » · {new Date(c.created_at).toLocaleString("fr-FR")}</p>
            <p className="mt-1 text-sm font-bold text-slate-800">{c.author_name}</p>
            <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{c.body}</p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => void decide(c, "approve")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">Publier</button>
              <button onClick={() => void decide(c, "delete")} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600">Supprimer</button>
            </div>
          </li>
        ))}
        {!items.length && !message && <li className="py-6 text-center text-sm text-slate-500">Aucun commentaire en attente.</li>}
      </ul>
    </section>
  );
}
