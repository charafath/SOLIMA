"use client";

import Link from "next/link";
import { useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";

/** Inscription aux actualités : case de consentement obligatoire, puis confirmation par e-mail (double opt-in). */
export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setState(null);
    try {
      const res = await apiFetch<{ message: string }>("/public/newsletter", { method: "POST", body: JSON.stringify({ email, consent }) });
      setState({ ok: true, text: res.message });
      setEmail(""); setConsent(false);
    } catch (err) { setState({ ok: false, text: errorMessage(err, "Inscription impossible pour le moment.") }); }
    finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-7xl px-4 py-6">
      <div className="flex flex-col gap-4 rounded-2xl bg-white/5 p-5 ring-1 ring-white/10 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="font-display text-lg font-extrabold text-white">Recevoir nos actualités</p>
          <p className="text-sm text-slate-400">Un e-mail à chaque nouvelle action publiée. Désinscription en un clic.</p>
        </div>
        <div className="w-full max-w-md">
          <div className="flex gap-2">
            <label htmlFor="newsletter-email" className="sr-only">Adresse e-mail</label>
            <input id="newsletter-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="votre@email.org" className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm text-white placeholder:text-slate-400 outline-none focus:border-red-400" />
            <button disabled={busy} className="rounded-xl bg-solima-red px-4 py-2.5 text-sm font-bold text-white hover:bg-solima-redDark disabled:opacity-60">{busy ? "…" : "S'inscrire"}</button>
          </div>
          <label className="mt-2 flex items-start gap-2 text-xs text-slate-400">
            <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
            <span>J&apos;accepte de recevoir les actualités de SOLIMA par e-mail (<Link href="/confidentialite" className="underline hover:text-white">confidentialité</Link>).</span>
          </label>
          {state && <p role="status" className={`mt-2 text-xs font-semibold ${state.ok ? "text-emerald-300" : "text-red-300"}`}>{state.text}</p>}
        </div>
      </div>
    </form>
  );
}
