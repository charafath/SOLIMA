import { SERVER_API_URL } from "@/lib/server-api";
type Counter = { key: string; label: string; value: number };


const FALLBACK: Counter[] = [
  { key: "patients", label: "Patients soignés", value: 420 },
  { key: "sessions", label: "Séances de rééducation", value: 680 },
  { key: "missions", label: "Missions réalisées", value: 5 },
];

const DESCRIPTIONS: Record<string, string> = {
  patients: "Consultations gratuites et suivi médical sur le terrain",
  sessions: "Prises en charge en kinésithérapie et autonomie motrice",
  missions: "Déploiements solidaires menés au Bénin",
};

async function getCounters(): Promise<Counter[]> {
  try {
    const res = await fetch(`${SERVER_API_URL}/public/counters`, { next: { revalidate: 300 } });
    if (!res.ok) return FALLBACK;
    const data = (await res.json()) as Counter[];
    return data.length > 0 ? data : FALLBACK;
  } catch {
    return FALLBACK;
  }
}

export default async function ImpactCounters() {
  const counters = await getCounters();

  return (
    <section aria-labelledby="impact-title" className="border-y border-slate-200/80 bg-solima-pearl">
      <div className="mx-auto max-w-6xl px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-block rounded-full border border-red-200/80 bg-red-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-solima-red">
            Résultats mesurables
          </span>
          <h2 id="impact-title" className="mt-3 text-2xl font-extrabold tracking-tight text-solima-ink md:text-3xl">
            Notre impact concret au Bénin
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Chaque intervention est suivie par nos équipes médicales et logistiques sur le terrain.
          </p>
        </div>

        <dl className="mt-10 grid gap-6 sm:grid-cols-3">
          {counters.map((c) => (
            <div
              key={c.key}
              className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300"
            >
              <div className="flex items-center justify-between">
                <span className="h-2.5 w-2.5 rounded-full bg-solima-red" aria-hidden="true" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Suivi SOLIMA
                </span>
              </div>
              <dd className="mt-4 font-display text-4xl font-extrabold tracking-tight text-solima-ink md:text-5xl">
                {c.value.toLocaleString("fr-FR")}
              </dd>
              <dt className="mt-2 text-base font-bold text-solima-ink">{c.label}</dt>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                {DESCRIPTIONS[c.key] ?? "Indicateur suivi par le bureau SOLIMA"}
              </p>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
