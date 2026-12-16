import Link from "next/link";
import { SERVER_API_URL } from "@/lib/server-api";
import { DEMO_MISSIONS, withDemo } from "@/lib/demo-content";
import Reveal from "../Reveal";
import { Icon } from "../icons";

type Mission = { id: number; title: string; location: string; host_structure: string | null; starts_on: string; ends_on: string; status: string; summary: string | null };

const STATUS: Record<string, { label: string; cls: string }> = {
  ongoing: { label: "En cours", cls: "bg-amber-400/15 text-amber-300" },
  planned: { label: "À venir", cls: "bg-blue-400/15 text-blue-200" },
  done: { label: "Réalisée", cls: "bg-emerald-400/15 text-emerald-300" },
};

async function getMissions(): Promise<Mission[]> {
  try {
    const res = await fetch(`${SERVER_API_URL}/public/missions`, { next: { revalidate: 300 } });
    return res.ok ? ((await res.json()) as Mission[]) : [];
  } catch {
    return [];
  }
}

/** En cours puis à venir (la plus proche d'abord), puis les dernières réalisées : 3 missions au plus, section masquée si aucune. */
export default async function HomeMissions() {
  const all = withDemo(await getMissions(), DEMO_MISSIONS);
  const rank = (m: Mission) => (m.status === "ongoing" ? 0 : m.status === "planned" ? 1 : 2);
  const missions = [...all]
    .sort((a, b) => rank(a) - rank(b) || (rank(a) < 2 ? a.starts_on.localeCompare(b.starts_on) : b.starts_on.localeCompare(a.starts_on)))
    .slice(0, 3);
  if (!missions.length) return null;

  return (
    <section aria-labelledby="missions-title" className="relative overflow-hidden bg-gradient-to-br from-[#0b1730] to-[#111c34] text-white">
      <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-solima-red/30 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-red-400">Sur le terrain</p>
            <h2 id="missions-title" className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">Nos missions</h2>
          </div>
          <Link href="/missions" className="inline-flex min-h-11 items-center text-sm font-semibold text-red-300 hover:text-white">Toutes les missions →</Link>
        </div>
        <ul className={`mt-7 grid gap-5 ${missions.length === 1 ? "" : missions.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
          {missions.map((m, i) => {
            const start = new Date(`${m.starts_on.slice(0, 10)}T12:00:00`); // midi : évite le décalage d’un jour selon le fuseau
            const status = STATUS[m.status] ?? STATUS.planned;
            return (
              <li key={m.id}><Reveal delay={i * 120} className="h-full"><div className="flex h-full gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm transition hover:-translate-y-1 hover:bg-white/10">
                <span className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-solima-red text-white shadow-lg shadow-red-950/40">
                  <span className="font-display text-xl font-extrabold leading-none">{start.getDate()}</span>
                  <span className="mt-1 text-[11px] font-semibold uppercase">{start.toLocaleDateString("fr-FR", { month: "short" }).replace(".", "")}</span>
                </span>
                <div className="min-w-0">
                  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.cls}`}>{status.label} · {start.getFullYear()}</span>
                  <h3 className="mt-2 font-bold leading-snug">{m.title}</h3>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-300"><Icon name="pin" className="h-3.5 w-3.5" />{m.location}</p>
                  {m.summary && <p className="mt-2 line-clamp-3 text-sm text-slate-300">{m.summary}</p>}
                </div>
              </div></Reveal></li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
