"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiFetch, errorMessage } from "@/lib/api";
import { Icon } from "./icons";

const PRESETS = [5000, 10000, 25000, 50000];
const field = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-solima-red focus:ring-2 focus:ring-red-100";

type Method = { operator: string; label: string; number: string; holder: string; instructions: string | null; ussd_template: string };
type Done = { reference: string; message: string; method?: Method; amount: number };

/** Code USSD préparé à partir du modèle réglé par l’administration (jamais le code secret du donateur). */
const ussdCode = (m: Method, amount: number) => m.ussd_template.replaceAll("{numero}", m.number).replaceAll("{montant}", String(amount));
// Les liens tel: contenant * ou # sont peu fiables sur iPhone : on y affiche le code à copier.
const isIOS = () => typeof navigator !== "undefined" && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

function CopyRow({ label, value, display }: { label: string; value: string; display?: string }) {
  const [copied, setCopied] = useState<"" | "ok" | "ko">("");
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-slate-200">
      <span className="min-w-0"><span className="block text-xs text-slate-500">{label}</span><span className="block break-all font-bold text-[#0b1730]">{display ?? value}</span></span>
      <button type="button" onClick={() => {
          const flash = (v: "ok" | "ko") => { setCopied(v); setTimeout(() => setCopied(""), 1800); };
          (navigator.clipboard ? navigator.clipboard.writeText(value) : Promise.reject()).then(() => flash("ok"), () => flash("ko"));
        }}
        className="shrink-0 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-solima-red hover:text-solima-red">{copied === "ok" ? "Copié ✓" : copied === "ko" ? "Copie impossible" : "Copier"}</button>
    </div>
  );
}

/** Promesse de don, avec paiement Mobile Money direct sur le téléphone du donateur si l’administration l’a activé. */
export default function PledgeForm() {
  const [amount, setAmount] = useState("10000");
  const [methods, setMethods] = useState<Method[]>([]);
  const [operator, setOperator] = useState("");
  const [ios, setIos] = useState(false);
  useEffect(() => {
    setIos(isIOS());
    apiFetch<Method[]>("/public/payment-methods").then(setMethods).catch(() => setMethods([]));
  }, []);
  const method = methods.find((m) => m.operator === operator);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError(null);
    try {
      const result = await apiFetch<{ reference: string; message: string }>("/donations/pledge", {
        method: "POST",
        body: JSON.stringify({
          amount: Number(amount),
          donor_name: form.get("donor_name"),
          donor_email: form.get("donor_email"),
          donor_phone: form.get("donor_phone") || null,
          consent_given: form.get("consent_given") === "on",
          operator: method?.operator ?? null,
        }),
      });
      setDone({ ...result, method, amount: Number(amount) });
    } catch (err) {
      setError(errorMessage(err, "L’envoi a échoué. Réessayez ou contactez-nous."));
    } finally {
      setBusy(false);
    }
  }

  if (done?.method) {
    const m = done.method;
    const code = ussdCode(m, done.amount);
    return (
      <div role="status" className="mt-6 space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <p className="flex items-center gap-2 font-bold text-emerald-900"><Icon name="check" className="h-5 w-5" strokeWidth={3} /> Don enregistré : finalisez le paiement {m.label}</p>
        <p className="text-sm text-emerald-800">{done.message}</p>
        {ios ? (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">Sur iPhone, copiez le code ci-dessous, ouvrez l’application Téléphone, collez-le puis appelez.</p>
        ) : (
          <a href={`tel:${code.replace(/#/g, "%23")}`} data-pay-link className="flex w-full items-center justify-center gap-2 rounded-xl bg-solima-red px-5 py-4 text-base font-bold text-white shadow-md hover:bg-solima-redDark">
            Ouvrir le paiement {m.label}
          </a>
        )}
        <div className="space-y-2">
          <CopyRow label="Code à composer" value={code} />
          <CopyRow label={`Numéro ${m.label} de SOLIMA`} value={m.number} />
          <CopyRow label="Titulaire du compte" value={m.holder} />
          <CopyRow label="Montant" value={String(done.amount)} display={`${done.amount.toLocaleString("fr-FR")} FCFA`} />
        </div>
        {m.instructions && <p className="whitespace-pre-line text-sm text-emerald-900"><b>Comment faire :</b> {m.instructions}</p>}
        <p className="text-xs text-emerald-800">Vous confirmez vous-même le paiement sur votre téléphone avec votre code secret. SOLIMA ne vous demandera jamais ce code. Référence du don : <code className="rounded bg-white px-1.5 py-0.5">{done.reference.slice(0, 8).toUpperCase()}</code></p>
      </div>
    );
  }

  if (done) {
    return (
      <div role="status" className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <p className="flex items-center gap-2 font-bold text-emerald-900"><Icon name="check" className="h-5 w-5" strokeWidth={3} /> Promesse de don enregistrée</p>
        <p className="mt-1.5 text-sm text-emerald-800">{done.message}</p>
        <p className="mt-2 text-xs text-emerald-700">Référence : <code className="rounded bg-white px-1.5 py-0.5">{done.reference.slice(0, 8).toUpperCase()}</code></p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <fieldset>
        <legend className="text-sm font-semibold text-slate-700">Montant de votre don (FCFA)</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => setAmount(String(p))} aria-pressed={amount === String(p)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition ${amount === String(p) ? "border-solima-red bg-solima-red text-white shadow-sm" : "border-slate-200 bg-white text-[#0b1730] hover:border-solima-red"}`}>
              {p.toLocaleString("fr-FR")}
            </button>
          ))}
        </div>
        <label className="mt-2 block text-xs text-slate-500">Autre montant
          <input type="number" min={500} step={500} required value={amount} onChange={(e) => setAmount(e.target.value)} className={field} />
        </label>
      </fieldset>
      {methods.length > 0 && (
        <fieldset>
          <legend className="text-sm font-semibold text-slate-700">Comment souhaitez-vous payer ?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {[...methods.map((m) => ({ value: m.operator, label: m.label, hint: "Paiement depuis votre téléphone" })), { value: "", label: "Autre moyen", hint: "Virement, espèces… la trésorerie vous recontacte" }].map((o) => (
              <label key={o.value || "autre"} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition ${operator === o.value ? "border-solima-red bg-red-50/60 ring-1 ring-solima-red" : "border-slate-200 bg-white hover:border-solima-red"}`}>
                <input type="radio" name="operator" value={o.value} checked={operator === o.value} onChange={() => setOperator(o.value)} className="mt-1 h-4 w-4 accent-solima-red" />
                <span><span className="block text-sm font-bold text-[#0b1730]">{o.label}</span><span className="block text-xs text-slate-500">{o.hint}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-slate-700">Nom complet<input name="donor_name" required maxLength={120} autoComplete="name" className={field} /></label>
        <label className="text-sm font-semibold text-slate-700">E-mail<input name="donor_email" type="email" required maxLength={160} autoComplete="email" className={field} /></label>
        <label className="text-sm font-semibold text-slate-700 sm:col-span-2">{method ? <>Numéro {method.label} qui va payer</> : <>Téléphone <span className="font-normal text-slate-400">(facultatif)</span></>}<input name="donor_phone" type="tel" maxLength={30} autoComplete="tel" required={!!method} className={field} /></label>
      </div>
      <label className="flex items-start gap-2 text-xs leading-5 text-slate-600">
        <input name="consent_given" type="checkbox" required className="mt-0.5 h-4 w-4 accent-solima-red" />
        <span>J’accepte que SOLIMA utilise ces informations pour me recontacter au sujet de mon don (<Link href="/confidentialite" className="underline">confidentialité</Link>).</span>
      </label>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-solima-red px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-solima-redDark disabled:opacity-60 sm:w-auto">
        <Icon name="heart" className="h-4 w-4" /> {busy ? "Envoi…" : method ? "Procéder au paiement" : "Je fais une promesse de don"}
      </button>
      <p className="text-xs text-slate-500">{method ? "Le paiement se fait sur votre téléphone : vous le confirmez vous-même avec votre code secret, que SOLIMA ne demande jamais." : "Aucun paiement n’est demandé sur ce site : notre trésorerie vous recontacte pour finaliser votre don (virement, Mobile Money ou remise en main propre)."}</p>
    </form>
  );
}
