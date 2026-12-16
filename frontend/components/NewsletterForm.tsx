"use client";

import Link from "next/link";
import { useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";
import { Icon } from "./icons";

// Même règle simple que la plupart des navigateurs : quelque chose@domaine.extension
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Inscription aux actualités : case de consentement obligatoire, puis confirmation par e-mail (double opt-in). */
export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!EMAIL_RE.test(value)) return setState({ ok: false, text: "Vérifiez l'adresse e-mail (exemple : prenom@domaine.fr)." });
    if (!consent) return setState({ ok: false, text: "Cochez la case de consentement pour recevoir nos actualités." });
    setBusy(true); setState(null);
    try {
      const res = await apiFetch<{ message: string }>("/public/newsletter", { method: "POST", body: JSON.stringify({ email: value, consent }) });
      setState({ ok: true, text: res.message });
      setEmail(""); setConsent(false);
    } catch (err) { setState({ ok: false, text: errorMessage(err, "Inscription impossible pour le moment.") }); }
    finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-7xl px-4 pt-10 sm:pt-12">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#13213f] to-[#0b1730] p-6 ring-1 ring-white/10 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-10">
        <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-solima-red/25 blur-2xl" aria-hidden="true" />
        <div className="relative flex items-start gap-4 lg:max-w-md">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-solima-red text-white shadow-lg shadow-red-950/40">
            <Icon name="mail" className="h-6 w-6" />
          </span>
          <div>
            <h2 className="font-display text-xl font-extrabold text-white sm:text-2xl">Recevoir nos actualités</h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-300">Un e-mail à chaque nouvelle action publiée. Désinscription en un clic.</p>
          </div>
        </div>

        <div className="relative mt-6 w-full lg:mt-0 lg:max-w-lg">
          <div className="flex flex-col gap-2.5 min-[480px]:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">Adresse e-mail</label>
            <input
              id="newsletter-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => { setEmail(e.target.value); if (state && !state.ok) setState(null); }}
              placeholder="votre@email.org"
              aria-invalid={state?.ok === false || undefined}
              aria-describedby={state ? "newsletter-status" : undefined}
              className="min-h-12 min-w-0 flex-1 rounded-2xl border border-white/15 bg-white/10 px-4 text-base text-white placeholder:text-slate-400 outline-none transition focus:border-red-400 focus:bg-white/15 focus:ring-2 focus:ring-red-400/30"
            />
            <button disabled={busy} className="btn-primary min-h-12 rounded-2xl px-6 text-[15px]">
              {busy ? "Envoi…" : <>S&apos;inscrire <Icon name="arrow-right" className="h-4 w-4" /></>}
            </button>
          </div>
          <label className="mt-4 flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-slate-300">
            <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); if (state && !state.ok) setState(null); }} className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded accent-solima-red" />
            <span>
              J&apos;accepte de recevoir les actualités de SOLIMA par e-mail. Voir la{" "}
              <Link href="/confidentialite" className="font-semibold text-white underline decoration-red-400 underline-offset-2 hover:text-red-200">politique de confidentialité</Link>.
            </span>
          </label>
          {state && (
            <p id="newsletter-status" role={state.ok ? "status" : "alert"} className={`mt-4 flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm font-medium ${state.ok ? "bg-emerald-400/10 text-emerald-200 ring-1 ring-emerald-400/30" : "bg-red-400/10 text-red-200 ring-1 ring-red-400/30"}`}>
              <Icon name={state.ok ? "check" : "close"} className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.5} />
              {state.text}
            </p>
          )}
        </div>
      </div>
    </form>
  );
}
