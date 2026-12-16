"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";

type Status = {
  mailer: string; host: string | null; port: number | string | null; username_set: boolean; password_set: boolean;
  from: string | null; admin_notify: string | null; queue: string; pending_jobs: number; failed_jobs: number;
  last_error: string | null; last_error_at: string | null; problems: string[];
};

/** Vérifie la configuration des e-mails (Brevo) sur le serveur et permet d'envoyer un e-mail de test. */
export default function MailDiagnostic() {
  const [status, setStatus] = useState<Status | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setStatus(await apiFetch<Status>("/admin/mail-status")); }
    catch (err) { setMessage({ ok: false, text: errorMessage(err, "Impossible de lire la configuration des e-mails.") }); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function sendTest() {
    setBusy(true); setMessage(null);
    try {
      const r = await apiFetch<{ ok: boolean; message: string }>("/admin/mail-test", { method: "POST" });
      setMessage({ ok: r.ok, text: r.message });
    } catch (err) { setMessage({ ok: false, text: errorMessage(err, "L’envoi du test a échoué.") }); }
    finally { setBusy(false); void load(); }
  }

  const row = (label: string, value: React.ReactNode, ok?: boolean) => (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 py-2.5 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className={`text-right font-semibold ${ok === false ? "text-red-700" : ok ? "text-emerald-700" : "text-slate-800"}`}>{value}</span>
    </div>
  );

  return <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-solima-red">Brevo</p>
        <h2 className="mt-2 text-lg font-extrabold text-[#081226]">E-mails</h2>
        <p className="mt-1 text-sm text-slate-500">Réglages réellement utilisés par le serveur. Le mot de passe n’est jamais affiché.</p>
      </div>
      <button type="button" data-mail-test onClick={() => void sendTest()} disabled={busy || !status} className="rounded-xl bg-[#c81e1e] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-red-800 disabled:opacity-60">
        {busy ? "Envoi…" : "M’envoyer un e-mail de test"}
      </button>
    </div>

    {message && <p role={message.ok ? "status" : "alert"} className={`mt-4 rounded-xl p-3 text-sm ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{message.text}</p>}

    {status && <>
      {status.problems.length > 0
        ? <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><p className="font-bold">À corriger dans Render (service solima-api → Environment) :</p><ul className="mt-2 list-disc space-y-1 pl-5">{status.problems.map((p) => <li key={p}>{p}</li>)}</ul></div>
        : <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">Configuration complète. Envoyez un test pour vérifier la connexion à Brevo.</p>}
      <div className="mt-4 grid gap-x-8 md:grid-cols-2">
        <div>
          {row("Mode d’envoi (MAIL_MAILER)", status.mailer, status.mailer === "smtp")}
          {row("Serveur", status.host ? `${status.host} : ${status.port}` : "—")}
          {row("Identifiant SMTP", status.username_set ? "renseigné" : "manquant", status.username_set)}
          {row("Clé SMTP", status.password_set ? "renseignée" : "manquante", status.password_set)}
        </div>
        <div>
          {row("Expéditeur", status.from ?? "—")}
          {row("Notifications internes", status.admin_notify ?? "administrateurs du site")}
          {row("E-mails en attente", status.pending_jobs)}
          {row("E-mails en échec", status.failed_jobs, status.failed_jobs === 0)}
        </div>
      </div>
      {status.last_error && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><b>Dernière erreur{status.last_error_at ? ` (${new Date(status.last_error_at).toLocaleString("fr-FR")})` : ""} :</b> {status.last_error}</p>}
    </>}
  </section>;
}
