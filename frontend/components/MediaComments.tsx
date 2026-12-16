"use client";

import { useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";
import type { ActionMediaItem } from "@/types/media";

type Comment = { id: number; author_name: string; body: string; created_at: string };
const field = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-solima-red focus:ring-2 focus:ring-red-100";

/** Légende complète et commentaires validés d'une publication ; un nouveau commentaire attend la validation de l'équipe. */
export default function MediaComments({ item, onClose }: { item: ActionMediaItem; onClose: () => void }) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiFetch<Comment[]>(`/public/media-posts/${item.id}/comments`).then(setComments).catch(() => setComments([]));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item.id, onClose]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    setBusy(true); setStatus(null);
    try {
      const r = await apiFetch<{ message: string }>(`/public/media-posts/${item.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ author_name: form.get("author_name"), body: form.get("body"), website: form.get("website") }),
      });
      setStatus({ ok: true, text: r.message });
      formEl.reset();
    } catch (err) {
      setStatus({ ok: false, text: errorMessage(err, "Envoi impossible. Réessayez dans quelques minutes.") });
    } finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="comments-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="comments-title" className="text-base font-bold text-slate-900">{item.title}</h3>
            {item.location && <p className="text-xs text-slate-500">{item.location}</p>}
          </div>
          <button type="button" onClick={onClose} className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200">Fermer</button>
        </div>
        {item.excerpt && <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{item.excerpt}</p>}

        <h4 className="mt-5 text-sm font-bold text-slate-900">Commentaires</h4>
        {comments === null ? <p className="mt-2 text-sm text-slate-500">Chargement…</p>
          : comments.length === 0 ? <p className="mt-2 text-sm text-slate-500">Aucun commentaire pour le moment. Soyez le premier !</p>
          : <ul className="mt-2 space-y-2" data-comments>
              {comments.map((c) => (
                <li key={c.id} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                  <p className="text-xs font-bold text-slate-800">{c.author_name} <span className="font-normal text-slate-400">· {new Date(c.created_at).toLocaleDateString("fr-FR")}</span></p>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{c.body}</p>
                </li>
              ))}
            </ul>}

        <form onSubmit={submit} className="mt-5 space-y-3 border-t border-slate-100 pt-4" data-comment-form>
          <label className="block text-xs font-semibold text-slate-600">Votre prénom ou nom<input name="author_name" required minLength={2} maxLength={60} autoComplete="given-name" className={field} /></label>
          <label className="block text-xs font-semibold text-slate-600">Votre commentaire<textarea name="body" required minLength={2} maxLength={1000} rows={3} className={field} /></label>
          {/* champ piège invisible pour les robots */}
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          {status && <p role="status" className={`rounded-xl p-3 text-sm ${status.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{status.text}</p>}
          <button disabled={busy} className="w-full rounded-xl bg-solima-red px-4 py-2.5 text-sm font-bold text-white hover:bg-solima-redDark disabled:opacity-60">{busy ? "Envoi…" : "Publier mon commentaire"}</button>
          <p className="text-xs text-slate-500">Les commentaires sont lus par l’équipe SOLIMA avant d’être affichés. Ne donnez pas d’informations médicales ou personnelles.</p>
        </form>
      </div>
    </div>
  );
}
