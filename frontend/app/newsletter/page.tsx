"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";

/** Liens des e-mails : un bouton à cliquer (un antivirus qui « visite » le lien ne confirme ni ne désinscrit personne). */
export default function NewsletterPage() {
  const [params, setParams] = useState<{ action: string; token: string } | null>(null);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setParams({ action: q.get("action") ?? "", token: q.get("token") ?? "" });
  }, []);

  const unsubscribe = params?.action === "unsubscribe";
  const valid = params && ["confirm", "unsubscribe"].includes(params.action) && params.token.length === 48;

  async function run() {
    if (!params) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ message: string }>(`/public/newsletter/${unsubscribe ? "unsubscribe" : "confirm"}`, { method: "POST", body: JSON.stringify({ token: params.token }) });
      setResult({ ok: true, text: res.message });
    } catch (err) { setResult({ ok: false, text: errorMessage(err, "Lien invalide ou expiré.") }); }
    finally { setBusy(false); }
  }

  return (
    <div className="bg-solima-pearl px-4 py-20">
      <div className="mx-auto max-w-lg rounded-3xl bg-white p-8 text-center shadow-card">
        <p className="text-xs font-bold uppercase tracking-[.18em] text-solima-red">Actualités SOLIMA</p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-solima-ink">
          {unsubscribe ? "Se désinscrire des actualités" : "Confirmer votre inscription"}
        </h1>
        {params && !valid && <p className="mt-4 text-sm text-slate-600">Ce lien est incomplet. Utilisez le lien reçu par e-mail.</p>}
        {valid && !result && (
          <button onClick={() => void run()} disabled={busy} className="btn-primary mt-6">
            {busy ? "…" : unsubscribe ? "Me désinscrire" : "Confirmer mon inscription"}
          </button>
        )}
        {result && <p role="status" className={`mt-6 rounded-xl p-3 text-sm font-semibold ${result.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{result.text}</p>}
        <Link href="/" className="mt-6 inline-block text-sm font-semibold text-solima-red hover:underline">Retour à l&apos;accueil</Link>
      </div>
    </div>
  );
}
