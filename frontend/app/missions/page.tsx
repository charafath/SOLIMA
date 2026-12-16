import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { Icon } from "@/components/icons";

import { SERVER_API_URL } from "@/lib/server-api";
import { DEMO_MISSIONS, withDemo } from "@/lib/demo-content";
import { getSlots, slotImage } from "@/lib/slots";
export const metadata: Metadata = {
  title: "Missions au Bénin",
  description: "Calendrier et bilans des missions humanitaires et médicales de SOLIMA au Bénin.",
};

type Mission = {
  id: number;
  title: string;
  location: string;
  host_structure: string | null;
  starts_on: string;
  ends_on: string;
  status?: string;
  summary: string | null;
};


// Aucune donnée inventée : si l'API est vide ou injoignable, la section reste vide.
const FALLBACK_MISSIONS: Mission[] = [];

async function getMissions(): Promise<Mission[]> {
  try {
    const res = await fetch(`${SERVER_API_URL}/public/missions`, { next: { revalidate: 300 } });
    if (!res.ok) return FALLBACK_MISSIONS;
    const data = (await res.json()) as Mission[];
    return data.length > 0 ? data : FALLBACK_MISSIONS;
  } catch {
    return FALLBACK_MISSIONS;
  }
}

export default async function MissionsPage() {
  const slots = await getSlots();
  const missions = withDemo(await getMissions(), DEMO_MISSIONS);

  return (
    <div className="bg-white">
      <PageHero
        eyebrow="Calendrier & bilans"
        title={<>Nos missions au <span className="text-red-400">Bénin</span></>}
        text="Les interventions réalisées et celles en préparation."
        image={slotImage(slots, "page-missions")}
        chips={[{ icon: "pin", label: "Parakou · Borgou" }, { icon: "stethoscope", label: "Missions médicales" }, { icon: "handshake", label: "Avec les structures locales" }]}
      />

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-6 md:grid-cols-2">
          {!missions.length && <p className="text-sm text-gray-500">Aucune mission publiée pour le moment.</p>}
          {missions.map((m) => {
            const isDone = m.status === "done";
            return (
              <article
                key={m.id}
                className="flex flex-col justify-between rounded-3xl bg-white p-7 shadow-card ring-1 ring-slate-200/70 transition hover:-translate-y-0.5 hover:shadow-soft"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        isDone
                          ? "bg-emerald-50 text-solima-green"
                          : "bg-red-50 text-solima-red"
                      }`}
                    >
                      {isDone ? "Mission réalisée" : "Mission en préparation"}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
                      <Icon name="calendar" className="h-3.5 w-3.5" /> Du {new Date(m.starts_on).toLocaleDateString("fr-FR")} au{" "}
                      {new Date(m.ends_on).toLocaleDateString("fr-FR")}
                    </span>
                  </div>

                  <h2 className="mt-4 text-xl font-extrabold text-solima-ink">{m.title}</h2>
                  <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-gray-500">
                    <span className="flex items-center gap-1"><Icon name="pin" className="h-3.5 w-3.5 text-solima-red" />{m.location}</span>
                    {m.host_structure && <span className="flex items-center gap-1"><Icon name="home" className="h-3.5 w-3.5 text-solima-red" />{m.host_structure}</span>}
                  </p>
                  {m.summary && (
                    <p className="mt-4 text-sm leading-relaxed text-gray-600">{m.summary}</p>
                  )}
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4">
                  <Link href="/don" className="text-sm font-semibold text-solima-red hover:underline">
                    Financer cette mission →
                  </Link>
                  {!isDone && (
                    <Link href="/benevoles" className="btn-secondary px-4 py-2 text-xs">
                      Participer comme bénévole
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
