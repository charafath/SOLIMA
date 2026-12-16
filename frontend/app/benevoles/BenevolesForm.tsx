"use client";

import { useState } from "react";
import { API_URL } from "@/lib/api";
import PageHero from "@/components/PageHero";
import { Icon } from "@/components/icons";

const PROFESSIONS = [
  "Médecin généraliste",
  "Médecin spécialiste",
  "Kinésithérapeute",
  "Infirmier(ère)",
  "Pharmacien(ne)",
  "Logisticien(ne) humanitaire",
];

const PERIODS = [
  "Février / Mars 2027",
  "Été 2027",
  "Automne 2027",
  "Disponibilité ponctuelle / soutien à distance",
];

export default function BenevolesForm({ heroImage }: { heroImage: string }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const type = "volunteer" as const;
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState("France");
  const [profession, setProfession] = useState(PROFESSIONS[0]);
  const [availabilities, setAvailabilities] = useState<string[]>([PERIODS[0]]);
  const [motivation, setMotivation] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [diplomaFile, setDiplomaFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  function togglePeriod(p: string) {
    setAvailabilities((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!cvFile) {
      setError("Veuillez joindre votre CV au format PDF (5 Mo maximum).");
      return;
    }
    setError(null);
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append("type", type);
      fd.append("full_name", fullName);
      fd.append("email", email);
      if (phone) fd.append("phone", phone);
      fd.append("profession", profession);
      if (country) fd.append("country", country);
      availabilities.forEach((a, idx) => fd.append(`availabilities[${idx}]`, a));
      if (motivation) fd.append("motivation", motivation);
      fd.append("cv", cvFile);
      if (diplomaFile) fd.append("diploma", diplomaFile);
      fd.append("consent_given", consent ? "1" : "0");

      const res = await fetch(`${API_URL}/volunteer-applications`, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: fd,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.message || "Erreur lors de l'envoi du dossier.");
      }
      const data = (await res.json()) as { id: number };
      setSubmittedId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur réseau.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-solima-pearl">
      <PageHero
        eyebrow="Recrutement & partenariats"
        title={<>Rejoindre les missions <span className="text-red-400">SOLIMA</span></>}
        text="Professionnels de santé ou partenaires matériels : votre dossier en 3 étapes."
        image={heroImage}
        chips={[{ icon: "stethoscope", label: "Médecins & infirmiers" }, { icon: "accessibility", label: "Kinésithérapeutes" }, { icon: "package", label: "Partenaires matériels" }]}
      />
      <ul className="relative z-10 mx-auto -mt-8 grid max-w-4xl gap-3 px-4 sm:grid-cols-3">
        {([["pin", "Missions au Bénin", "Parakou et le Borgou"], ["users", "Une équipe soudée", "France et Bénin"], ["shield", "Dossier sécurisé", "Données protégées (RGPD)"]] as const).map(([icon, title, text]) => (
          <li key={title} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-200/70">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red-50 text-solima-red"><Icon name={icon} className="h-5 w-5" /></span>
            <span><span className="block text-sm font-bold text-solima-ink">{title}</span><span className="block text-xs text-slate-500">{text}</span></span>
          </li>
        ))}
      </ul>

      <section className="mx-auto max-w-4xl px-4 py-12">
        {submittedId ? (
          <div className="card border-solima-green/40 text-center sm:p-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl font-bold text-solima-green">
              ✓
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-solima-ink">
              Candidature enregistrée (Dossier #{submittedId})
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-gray-600">
              Merci <strong>{fullName}</strong>. Un e-mail de confirmation vient d&apos;être envoyé
              à <strong>{email}</strong>. Notre bureau médical et logistique reviendra vers vous
              très prochainement.
            </p>
          </div>
        ) : (
          <div className="card sm:p-8">
            <div className="mb-8 grid grid-cols-3 gap-2 border-b border-gray-100 pb-6">
              {[
                { n: 1, label: "1. Profil & Coordonnées" },
                { n: 2, label: "2. Disponibilités" },
                { n: 3, label: "3. Justificatifs PDF" },
              ].map((s) => (
                <button
                  key={s.n}
                  type="button"
                  onClick={() => setStep(s.n as 1 | 2 | 3)}
                  className={`rounded-xl px-3 py-2.5 text-left text-xs font-bold transition ${
                    step === s.n
                      ? "bg-solima-red text-white"
                      : step > s.n
                        ? "bg-emerald-50 text-solima-green"
                        : "bg-solima-pearl text-gray-500"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {error && (
              <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-solima-red">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {step === 1 && (
                <div className="space-y-5">
                  <p className="rounded-xl bg-blue-50 p-3 text-sm text-blue-900">Vous souhaitez représenter une organisation partenaire ? <a href="/devenir-partenaire" className="font-bold underline">Utilisez le formulaire partenaire dédié.</a></p>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-field">Nom et prénom *</label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="input-field"
                        placeholder="Dr Amina Bio"
                      />
                    </div>
                    <div>
                      <label className="label-field">Spécialité / Profession *</label>
                      <select
                        value={profession}
                        onChange={(e) => setProfession(e.target.value)}
                        className="input-field"
                      >
                        {PROFESSIONS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="label-field">E-mail *</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="input-field"
                        placeholder="amina@exemple.org"
                      />
                    </div>
                    <div>
                      <label className="label-field">Téléphone</label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="input-field"
                        placeholder="+33 6 ... / +229 ..."
                      />
                    </div>
                    <div>
                      <label className="label-field">Pays de résidence</label>
                      <input
                        type="text"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        if (!fullName || !email) {
                          setError("Renseignez votre nom et votre e-mail avant de continuer.");
                          return;
                        }
                        setError(null);
                        setStep(2);
                      }}
                      className="btn-primary"
                    >
                      Étape suivante →
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <label className="label-field">Périodes de disponibilité envisagées</label>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {PERIODS.map((p) => {
                        const checked = availabilities.includes(p);
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => togglePeriod(p)}
                            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                              checked
                                ? "border-solima-red bg-red-50/60 text-solima-ink"
                                : "border-gray-200 bg-white text-gray-600"
                            }`}
                          >
                            <span>{p}</span>
                            <span className="font-bold text-solima-red">{checked ? "✓" : "+"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="label-field">Motivation &amp; expérience terrain</label>
                    <textarea
                      rows={4}
                      value={motivation}
                      onChange={(e) => setMotivation(e.target.value)}
                      className="input-field"
                      placeholder="Décrivez brièvement votre parcours, vos expériences associatives ou le matériel proposé..."
                    />
                  </div>

                  <div className="flex justify-between">
                    <button type="button" onClick={() => setStep(1)} className="btn-secondary">
                      ← Précédent
                    </button>
                    <button type="button" onClick={() => setStep(3)} className="btn-primary">
                      Étape suivante →
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-dashed border-gray-300 bg-solima-pearl p-5">
                      <label className="label-field">Curriculum Vitae (PDF, max 5 Mo) *</label>
                      <input
                        type="file"
                        accept="application/pdf"
                        required
                        onChange={(e) => setCvFile(e.target.files?.[0] ?? null)}
                        className="mt-2 block w-full text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-solima-ink file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-gray-800"
                      />
                      {cvFile && (
                        <p className="mt-2 text-xs font-semibold text-solima-green">
                          Fichier sélectionné : {cvFile.name}
                        </p>
                      )}
                    </div>

                    <div className="rounded-2xl border border-dashed border-gray-300 bg-solima-pearl p-5">
                      <label className="label-field">Diplôme / Inscription Ordre (PDF, optionnel)</label>
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) => setDiplomaFile(e.target.files?.[0] ?? null)}
                        className="mt-2 block w-full text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-solima-ink file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-gray-800"
                      />
                      {diplomaFile && (
                        <p className="mt-2 text-xs font-semibold text-solima-green">
                          Fichier sélectionné : {diplomaFile.name}
                        </p>
                      )}
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 rounded-xl bg-solima-pearl p-4 text-xs text-gray-600">
                    <input
                      type="checkbox"
                      required
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 rounded border-gray-300 text-solima-red focus:ring-solima-red"
                    />
                    <span>
                      J&apos;accepte que mes justificatifs (CV, diplôme) soient conservés de manière
                      chiffrée par le bureau SOLIMA pour l&apos;étude de ma candidature (RGPD —
                      droit d&apos;accès et d&apos;effacement sur simple demande).
                    </span>
                  </label>

                  <div className="flex justify-between">
                    <button type="button" onClick={() => setStep(2)} className="btn-secondary">
                      ← Précédent
                    </button>
                    <button type="submit" disabled={submitting} className="btn-primary">
                      {submitting ? "Envoi sécurisé en cours..." : "Envoyer ma candidature"}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
