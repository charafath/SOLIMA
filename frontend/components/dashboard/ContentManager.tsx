"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage, refreshPublicSite } from "@/lib/api";
import MediaPublishForm from "@/components/MediaPublishForm";
import { BrandIcon, SOCIAL_BRANDS, type SocialNetwork } from "@/components/BrandLogos";

const NETWORKS: { key: SocialNetwork; hint: string }[] = [
  { key: "facebook", hint: "https://www.facebook.com/…" },
  { key: "instagram", hint: "https://www.instagram.com/…" },
  { key: "whatsapp", hint: "Numéro avec indicatif : +229 01 23 45 67 89" },
  { key: "youtube", hint: "https://www.youtube.com/@…" },
  { key: "tiktok", hint: "https://www.tiktok.com/@…" },
  { key: "x", hint: "https://x.com/…" },
];
/** Le lien WhatsApp enregistré (https://wa.me/229…) est réaffiché sous forme de numéro. */
const toDraft = (network: string, url: string) => (network === "whatsapp" ? url.replace("https://wa.me/", "+") : url);

type News = { id: number; title: string; category: string | null; location: string | null; excerpt: string | null; cover_image_url: string | null; is_published: boolean; published_at: string | null };

type Content = {
  counters: { key: string; label: string; value: number }[];
  documents: { id: number; title: string; category: string; year: number | null; file_path: string }[];
  missions: { id: number; title: string; location: string; starts_on: string; status: string; is_public: boolean }[];
  news: News[];
  socials: { network: string; url: string }[];
};

const card = "mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";
const input = "mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#c81e1e]";
const label = "text-sm font-semibold text-slate-700";
const primary = "rounded-xl bg-[#c81e1e] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-red-800 disabled:opacity-60";
const small = "rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50";
const STATUS: Record<string, string> = { planned: "Prévue", ongoing: "En cours", done: "Terminée" };

function Badge({ on }: { on: boolean }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${on ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{on ? "Publié" : "Masqué"}</span>;
}

/** Gestion du contenu public : compteurs, documents de transparence, missions et actualités. */
export default function ContentManager() {
  const [content, setContent] = useState<Content | null>(null);
  const [counterDraft, setCounterDraft] = useState<Record<string, string>>({});
  const [socialDraft, setSocialDraft] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiFetch<Content>("/admin/content");
      setContent(data);
      setCounterDraft(Object.fromEntries(data.counters.map((c) => [c.key, String(c.value)])));
      setSocialDraft(Object.fromEntries((data.socials ?? []).map((x) => [x.network, toDraft(x.network, x.url)])));
    } catch (err) { setMessage({ ok: false, text: errorMessage(err, "Chargement du contenu impossible.") }); }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true); setMessage(null);
    try { await action(); setMessage({ ok: true, text: success }); void refreshPublicSite(); await load(); return true; }
    catch (err) { setMessage({ ok: false, text: errorMessage(err, "L’opération a échoué.") }); return false; }
    finally { setBusy(false); }
  }

  const json = (method: string, body: unknown) => ({ method, body: JSON.stringify(body) });

  async function addDocument(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const ok = await run(() => apiFetch("/admin/content/documents", { method: "POST", body: new FormData(form) }), "Document publié sur la page transparence.");
    if (ok) form.reset();
  }

  async function addMission(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const ok = await run(() => apiFetch("/missions", json("POST", { ...data, is_public: data.is_public === "on" })), "Mission enregistrée.");
    if (ok) form.reset();
  }

  async function editNews(event: React.FormEvent<HTMLFormElement>, id: number) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (!(data.get("cover_image") as File | null)?.size) data.delete("cover_image");
    if (await run(() => apiFetch(`/media-posts/${id}`, { method: "POST", body: data }), "Publication mise à jour sur le site.")) setEditing(null);
  }

  return <>
    {message && <p role={message.ok ? "status" : "alert"} className={`mt-6 rounded-xl border p-3 text-sm ${message.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}>{message.text}</p>}

    <section className={card}>
      <p className="text-xs font-bold uppercase tracking-[.16em] text-solima-red">Contenu du site</p>
      <h2 className="mt-2 text-lg font-extrabold text-[#081226]">Chiffres d’impact</h2>
      <p className="mt-1 text-sm text-slate-500">Affichés sur la page d’accueil.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {content?.counters.map((c) => <form key={c.key} onSubmit={(e) => { e.preventDefault(); void run(() => apiFetch(`/admin/content/counters/${c.key}`, json("PUT", { value: Number(counterDraft[c.key]) })), `« ${c.label} » mis à jour.`); }} className="flex items-end gap-2">
          <label className={`${label} flex-1`}>{c.label}<input type="number" min={0} required value={counterDraft[c.key] ?? ""} onChange={(e) => setCounterDraft({ ...counterDraft, [c.key]: e.target.value })} className={input} /></label>
          <button disabled={busy} className={small}>Enregistrer</button>
        </form>)}
      </div>
    </section>

    <section className={card} id="reseaux">
      <h2 className="text-lg font-extrabold text-[#081226]">Réseaux sociaux</h2>
      <p className="mt-1 text-sm text-slate-500">Collez l’adresse de chaque page SOLIMA. Les logos apparaissent en bas de toutes les pages et sur la page Contact. Laissez vide et enregistrez pour retirer un réseau.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {NETWORKS.map(({ key, hint }) => {
          const brand = SOCIAL_BRANDS[key];
          const saved = content?.socials?.some((x) => x.network === key);
          return <form key={key} data-social={key} onSubmit={(e) => { e.preventDefault(); const v = (socialDraft[key] ?? "").trim(); void run(() => apiFetch(`/admin/content/socials/${key}`, json("PUT", { url: v })), v ? `Lien ${brand.label} enregistré : il apparaît sur le site.` : `${brand.label} retiré du site.`); }} className="flex items-end gap-2">
            <label className={`${label} flex-1`}>
              <span className="flex items-center gap-2"><BrandIcon path={brand.path} color={brand.color} className="h-4 w-4" />{brand.label}{saved && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">En ligne</span>}</span>
              <input type={key === "whatsapp" ? "tel" : "text"} inputMode={key === "whatsapp" ? "tel" : "url"} maxLength={300} value={socialDraft[key] ?? ""} onChange={(e) => setSocialDraft({ ...socialDraft, [key]: e.target.value })} className={input} placeholder={hint} />
            </label>
            <button disabled={busy} className={small}>Enregistrer</button>
          </form>;
        })}
      </div>
    </section>

    <section className={card}>
      <h2 className="text-lg font-extrabold text-[#081226]">Documents de transparence</h2>
      <form onSubmit={addDocument} className="mt-5 grid gap-4 md:grid-cols-2">
        <label className={`${label} md:col-span-2`}>Titre<input name="title" required maxLength={200} className={input} placeholder="Rapport moral 2026" /></label>
        <label className={label}>Catégorie<select name="category" className={`${input} bg-white`}><option value="rapport_moral">Rapport moral</option><option value="bilan_financier">Bilan financier</option><option value="statuts">Statuts</option></select></label>
        <label className={label}>Année<input name="year" type="number" min={2000} max={2100} className={input} /></label>
        <label className={`${label} md:col-span-2`}>Fichier PDF (20 Mo max.)<input name="file" type="file" accept="application/pdf" required className={input} /></label>
        <div className="md:col-span-2"><button disabled={busy} className={primary}>Publier le document</button></div>
      </form>
      <ul className="mt-6 divide-y divide-slate-100">
        {content?.documents.map((d) => <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
          <a href={d.file_path} target="_blank" rel="noreferrer" className="font-semibold text-slate-800 hover:underline">{d.title}{d.year ? ` (${d.year})` : ""}</a>
          <button onClick={() => { if (confirm(`Supprimer « ${d.title} » ?`)) void run(() => apiFetch(`/admin/content/documents/${d.id}`, { method: "DELETE" }), "Document supprimé."); }} disabled={busy} className={small}>Supprimer</button>
        </li>)}
        {content && !content.documents.length && <li className="py-3 text-sm text-slate-500">Aucun document.</li>}
      </ul>
    </section>

    <section className={card}>
      <h2 className="text-lg font-extrabold text-[#081226]">Missions</h2>
      <form onSubmit={addMission} className="mt-5 grid gap-4 md:grid-cols-2">
        <label className={label}>Titre<input name="title" required maxLength={180} className={input} /></label>
        <label className={label}>Lieu<input name="location" required maxLength={120} className={input} /></label>
        <label className={label}>Structure d’accueil<input name="host_structure" maxLength={180} className={input} /></label>
        <label className={label}>Statut<select name="status" className={`${input} bg-white`}><option value="planned">Prévue</option><option value="ongoing">En cours</option><option value="done">Terminée</option></select></label>
        <label className={label}>Début<input name="starts_on" type="date" required className={input} /></label>
        <label className={label}>Fin<input name="ends_on" type="date" required className={input} /></label>
        <label className={`${label} md:col-span-2`}>Résumé<textarea name="summary" maxLength={3000} rows={3} className={input} /></label>
        <label className="flex items-center gap-2 text-sm text-slate-700"><input name="is_public" type="checkbox" defaultChecked /> Visible sur le site</label>
        <div className="md:col-span-2"><button disabled={busy} className={primary}>Ajouter la mission</button></div>
      </form>
      <ul className="mt-6 divide-y divide-slate-100">
        {content?.missions.map((m) => <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
          <span><span className="font-semibold text-slate-800">{m.title}</span> <span className="text-slate-500">· {m.location} · {STATUS[m.status] ?? m.status}</span></span>
          <span className="flex items-center gap-2"><Badge on={m.is_public} /><button onClick={() => void run(() => apiFetch(`/admin/content/missions/${m.id}`, json("PATCH", { is_public: !m.is_public })), m.is_public ? "Mission masquée." : "Mission publiée.")} disabled={busy} className={small}>{m.is_public ? "Masquer" : "Publier"}</button></span>
        </li>)}
        {content && !content.missions.length && <li className="py-3 text-sm text-slate-500">Aucune mission.</li>}
      </ul>
    </section>

    <section className={card}>
      <h2 className="text-lg font-extrabold text-[#081226]">Actualités</h2>
      <div className="mt-5"><MediaPublishForm onCreated={() => void load()} /></div>
      <ul className="mt-6 divide-y divide-slate-100">
        {content?.news.map((n) => <li key={n.id} className="py-3 text-sm"><div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-semibold text-slate-800">{n.title}</span>
          <span className="flex items-center gap-2"><Badge on={n.is_published} />
            <button onClick={() => setEditing(editing === n.id ? null : n.id)} disabled={busy} className={small}>{editing === n.id ? "Fermer" : "Modifier"}</button>
            <button onClick={() => void run(() => apiFetch(`/admin/content/news/${n.id}`, json("PATCH", { is_published: !n.is_published })), n.is_published ? "Actualité masquée." : "Actualité publiée.")} disabled={busy} className={small}>{n.is_published ? "Masquer" : "Publier"}</button>
            <button onClick={() => { if (confirm(`Supprimer « ${n.title} » et ses images ?`)) void run(() => apiFetch(`/media-posts/${n.id}`, { method: "DELETE" }), "Actualité supprimée."); }} disabled={busy} className={small}>Supprimer</button>
          </span></div>
          {editing === n.id && <form onSubmit={(e) => void editNews(e, n.id)} className="mt-4 grid gap-4 rounded-xl bg-slate-50 p-4 md:grid-cols-2">
            <label className={`${label} md:col-span-2`}>Titre<input name="title" required maxLength={140} defaultValue={n.title} className={input} /></label>
            <label className={label}>Catégorie<input name="category" maxLength={60} defaultValue={n.category ?? ""} className={input} /></label>
            <label className={label}>Lieu<input name="location" maxLength={120} defaultValue={n.location ?? ""} className={input} /></label>
            <label className={`${label} md:col-span-2`}>Description<textarea name="excerpt" maxLength={280} rows={3} defaultValue={n.excerpt ?? ""} className={input} /></label>
            <label className={label}>Date de publication<input name="published_at" type="date" defaultValue={n.published_at?.slice(0, 10) ?? ""} className={input} /></label>
            <label className={label}>Nouvelle image (facultatif)<input name="cover_image" type="file" accept="image/*" className={input} /></label>
            <p className="text-xs text-slate-500 md:col-span-2">Sans nouvelle image, l’image actuelle est conservée ; sans image du tout, le site affiche l’image permanente de l’emplacement.</p>
            <div className="md:col-span-2"><button disabled={busy} className={primary}>Enregistrer les modifications</button></div>
          </form>}
        </li>)}
        {content && !content.news.length && <li className="py-3 text-sm text-slate-500">Aucune actualité.</li>}
      </ul>
    </section>
  </>;
}
