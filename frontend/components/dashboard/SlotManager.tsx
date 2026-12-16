"use client";

/* eslint-disable @next/next/no-img-element -- aperçus venant de l'API (autre domaine) ou du site : <img> volontaire */
import { useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage, refreshPublicSite } from "@/lib/api";
import { SLOTS, type SlotImages, type SlotKey } from "@/lib/slots";
import type { ActionMediaItem } from "@/types/media";

const field = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-solima-red focus:ring-2 focus:ring-red-100";

/** Emplacements : la secrétaire choisit l'image de chaque endroit du site (nouvelle photo ou photo déjà publiée). */
export default function SlotManager() {
  const [slots, setSlots] = useState<SlotImages>({});
  const [photos, setPhotos] = useState<ActionMediaItem[]>([]);
  const [message, setMessage] = useState<Partial<Record<SlotKey, { ok: boolean; text: string }>>>({});
  const [busy, setBusy] = useState<SlotKey | null>(null);

  const load = useCallback(async () => {
    const [s, feed] = await Promise.all([
      // no-store : le navigateur garde ces listes 60 s ; une photo publiée à l’instant doit apparaître tout de suite.
      apiFetch<SlotImages>("/public/site-slots", { cache: "no-store" }).catch(() => ({})),
      apiFetch<{ data: ActionMediaItem[] }>("/public/media-feed", { cache: "no-store" }).catch(() => ({ data: [] })),
    ]);
    setSlots(s);
    setPhotos((feed.data ?? []).filter((p) => p.cover_image_url));
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function run(key: SlotKey, request: () => Promise<{ message: string }>) {
    setBusy(key);
    try {
      const r = await request();
      setMessage((m) => ({ ...m, [key]: { ok: true, text: `${r.message} Visible sur le site d’ici quelques instants.` } }));
      await load();
      void refreshPublicSite();
    } catch (err) {
      setMessage((m) => ({ ...m, [key]: { ok: false, text: errorMessage(err, "Enregistrement impossible.") } }));
    } finally { setBusy(null); }
  }

  function submit(key: SlotKey, event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = form.get("image");
    const body = new FormData();
    if (file instanceof File && file.size > 0) body.set("image", file);
    else if (form.get("media_post_id")) body.set("media_post_id", String(form.get("media_post_id")));
    if (form.get("alt")) body.set("alt", String(form.get("alt")));
    void run(key, () => apiFetch(`/admin/site-slots/${key}`, { method: "POST", body }));
  }

  const groups = [...new Set(SLOTS.map((s) => s.group))];

  return (
    <section className="mt-5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-extrabold text-[#081226]">Emplacements des images</h2>
      <p className="mt-1 text-sm text-slate-500">
        Choisissez l’image de chaque endroit du site : envoyez une nouvelle photo (format paysage conseillé, 5 Mo maximum) ou reprenez une photo déjà publiée dans « Photos &amp; vidéos ». Utilisez des photos de SOLIMA, avec l’accord des personnes visibles.
      </p>
      {groups.map((group) => (
        <div key={group} className="mt-6">
          <h3 className="text-sm font-bold uppercase tracking-wide text-solima-red">{group}</h3>
          <div className="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {SLOTS.filter((s) => s.group === group).map((slot) => {
              const current = slots[slot.key];
              const msg = message[slot.key];
              return (
                <form key={slot.key} data-slot={slot.key} onSubmit={(e) => submit(slot.key, e)} className="flex flex-col rounded-2xl border border-slate-200 p-3">
                  <div className="relative aspect-[2/1] overflow-hidden rounded-xl bg-slate-100">
                    <img src={current?.image_url ?? slot.image} alt="" className="h-full w-full object-cover" />
                    <span className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${current ? "bg-emerald-600 text-white" : "bg-white/90 text-slate-600"}`}>{current ? "Personnalisée" : "Image d’origine"}</span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-slate-800">{slot.label}</p>
                  <label className="mt-2 block text-xs font-semibold text-slate-600">Nouvelle photo
                    <input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold" />
                  </label>
                  {photos.length > 0 && (
                    <label className="mt-2 block text-xs font-semibold text-slate-600">ou une photo déjà publiée
                      <select name="media_post_id" defaultValue="" className={field}>
                        <option value="">—</option>
                        {photos.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                      </select>
                    </label>
                  )}
                  <label className="mt-2 block text-xs font-semibold text-slate-600">Description de l’image (pour les malvoyants)
                    <input name="alt" maxLength={160} defaultValue={current?.alt ?? ""} className={field} />
                  </label>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button disabled={busy === slot.key} className="rounded-xl bg-solima-red px-4 py-2 text-sm font-bold text-white hover:bg-solima-redDark disabled:opacity-60">{busy === slot.key ? "Envoi…" : "Enregistrer"}</button>
                    {current && (
                      <button type="button" disabled={busy === slot.key}
                        onClick={() => window.confirm("Remettre l’image d’origine ?") && void run(slot.key, () => apiFetch(`/admin/site-slots/${slot.key}`, { method: "DELETE" }))}
                        className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:border-solima-red">Image d’origine</button>
                    )}
                  </div>
                  {msg && <p role="status" className={`mt-2 text-xs ${msg.ok ? "text-emerald-700" : "text-red-700"}`}>{msg.text}</p>}
                </form>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
