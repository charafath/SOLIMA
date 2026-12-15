import { API_URL } from "@/lib/api";
import { Icon, type IconName } from "../icons";

type Counter = { key: string; label: string; value: number };

// Valeurs de repli si l'API est injoignable ; les vrais chiffres viennent de la table `counters` (modifiables en base).
const FALLBACK: Counter[] = [
  { key: "patients", label: "Patients", value: 420 },
  { key: "sessions", label: "Séances", value: 680 },
  { key: "missions", label: "Missions", value: 5 },
];

async function getCounters(): Promise<Record<string, number>> {
  let list = FALLBACK;
  try {
    const res = await fetch(`${API_URL}/public/counters`, { next: { revalidate: 300 } });
    if (res.ok) {
      const data = (await res.json()) as Counter[];
      if (data.length > 0) list = data;
    }
  } catch {
    // on garde les valeurs de repli
  }
  return Object.fromEntries(list.map((c) => [c.key, c.value]));
}

export default async function HomeStats() {
  const c = await getCounters();
  const fmt = (n?: number) => (n ?? 0).toLocaleString("fr-FR");

  const items: { icon: IconName; value: string; label: string; underline?: boolean }[] = [
    { icon: "users", value: `${fmt(c.patients)}+`, label: "Patients accompagnés" },
    { icon: "accessibility", value: `${fmt(c.sessions)}+`, label: "Séances de rééducation" },
    { icon: "handshake", value: fmt(c.missions), label: "Missions réalisées" },
    { icon: "globe", value: "France / Bénin", label: "Une solidarité sans frontières", underline: true },
  ];

  return (
    <section aria-label="SOLIMA en chiffres" className="mx-auto max-w-7xl px-4 pt-4">
      <dl className="grid grid-cols-2 gap-y-5 rounded-2xl border border-slate-200/80 bg-white px-2 py-4 shadow-card lg:grid-cols-4 lg:divide-x lg:divide-slate-200">
        {items.map((it) => (
          <div key={it.label} className="flex items-center gap-3 px-4 sm:px-6">
            <Icon name={it.icon} className="h-9 w-9 shrink-0 text-solima-red sm:h-11 sm:w-11" strokeWidth={1.75} />
            <div>
              <dd className="font-display text-xl font-extrabold leading-tight text-solima-ink sm:text-2xl">{it.value}</dd>
              <dt className={`text-xs text-slate-700 sm:text-sm ${it.underline ? "underline decoration-solima-red decoration-2 underline-offset-4" : ""}`}>
                {it.label}
              </dt>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}
