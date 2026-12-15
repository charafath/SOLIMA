"use client";

import { useEffect, useState } from "react";
import ActionMediaFeed from "@/components/ActionMediaFeed";
import MediaPublishForm from "@/components/MediaPublishForm";
import { apiFetch, errorMessage, refreshPublicSite } from "@/lib/api";
import type { ActionMediaItem } from "@/types/media";

/** Photos, galeries et vidéos de la page Actions : publication et suppression, comme dans l'espace terrain. */
export default function MediaManager() {
  const [items, setItems] = useState<ActionMediaItem[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    apiFetch<{ data: ActionMediaItem[] }>("/public/media-feed")
      .then((r) => setItems(r.data ?? []))
      .catch((err) => setMessage({ ok: false, text: errorMessage(err, "Chargement des publications impossible.") }));
  }, []);

  async function remove(item: ActionMediaItem) {
    if (!window.confirm(`Supprimer « ${item.title} » ?`)) return;
    try {
      await apiFetch(`/media-posts/${item.id}`, { method: "DELETE" });
      setItems((prev) => prev.filter((m) => m.id !== item.id));
      void refreshPublicSite();
      setMessage({ ok: true, text: "Publication supprimée." });
    } catch (err) { setMessage({ ok: false, text: errorMessage(err, "Suppression impossible.") }); }
  }

  return <section className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6">
    <h2 className="text-lg font-extrabold text-[#081226]">Photos &amp; vidéos</h2>
    <p className="mt-1 text-sm text-slate-500">Visibles sur la page Actions dès leur publication.</p>
    {message && <p role="status" className={`mt-4 rounded-xl p-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>}
    <div className="mt-5 grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <MediaPublishForm onCreated={(item) => { setItems((prev) => [item, ...prev]); setMessage({ ok: true, text: "Publication en ligne sur la page Actions." }); }} />
      </div>
      <div className="lg:col-span-7">
        <ActionMediaFeed items={items} title="Déjà publié" subtitle="Aperçu du fil public" onDelete={remove} />
      </div>
    </div>
  </section>;
}
