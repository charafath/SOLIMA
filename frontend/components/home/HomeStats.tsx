import { API_URL } from "@/lib/api";
import { DEMO_COUNTERS, withDemo } from "@/lib/demo-content";
import CountUp from "../CountUp";
import Reveal from "../Reveal";
import { Icon, type IconName } from "../icons";

type Counter = { key: string; label: string; value: number };

const STYLE: Record<string, { icon: IconName; tone: string; label: string }> = {
  patients: { icon: "users", tone: "bg-blue-600", label: "Patients accompagnés" },
  sessions: { icon: "accessibility", tone: "bg-solima-red", label: "Séances de rééducation" },
  missions: { icon: "globe", tone: "bg-emerald-600", label: "Missions réalisées" },
};

async function getCounters(): Promise<Counter[]> {
  try {
    const res = await fetch(`${API_URL}/public/counters`, { next: { revalidate: 300 } });
    return res.ok ? ((await res.json()) as Counter[]) : [];
  } catch {
    return [];
  }
}

/** Chiffres d'impact saisis depuis le tableau de bord : un compteur à 0 n'est pas affiché (pas de « 0+ » sur le site). */
export default async function HomeStats() {
  const counters = withDemo((await getCounters()).filter((c) => c.value > 0), DEMO_COUNTERS);
  const items = [
    ...counters.map((c) => ({
      key: c.key,
      icon: STYLE[c.key]?.icon ?? ("heart" as IconName),
      tone: STYLE[c.key]?.tone ?? "bg-solima-red",
      value: <CountUp value={c.value} /> as React.ReactNode,
      label: STYLE[c.key]?.label ?? c.label,
    })),
    { key: "pays", icon: "handshake" as IconName, tone: "bg-[#0b1730]", value: "France · Bénin" as React.ReactNode, label: "Une solidarité sans frontières" },
  ];
  const cols = ["sm:grid-cols-1", "sm:grid-cols-2", "sm:grid-cols-3", "sm:grid-cols-2 lg:grid-cols-4"][items.length - 1] ?? "sm:grid-cols-2 lg:grid-cols-4";

  return (
    <section aria-label="SOLIMA en chiffres" className="mx-auto mt-5 max-w-7xl px-4">
      <dl className={`grid gap-4 ${cols}`}>
        {items.map((it, i) => (
          <Reveal key={it.key} delay={i * 100}><div className="flex h-full items-center gap-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-soft transition hover:-translate-y-1 hover:shadow-xl">
            <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white ${it.tone}`}>
              <Icon name={it.icon} className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <dd className="font-display text-2xl font-extrabold leading-tight text-solima-ink">{it.value}</dd>
              <dt className="text-sm text-slate-600">{it.label}</dt>
            </div>
          </div></Reveal>
        ))}
      </dl>
    </section>
  );
}
