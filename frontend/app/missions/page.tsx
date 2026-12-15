import type { Metadata } from "next";
import Link from "next/link";

import { SERVER_API_URL } from "@/lib/server-api";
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


const FALLBACK_MISSIONS: Mission[] = [
  {
    id: 1,
    title: "Mission Pluridisciplinaire & Appareillage — Borgou",
    location: "Parakou & Tchaourou, Bénin",
    host_structure: "Centre de Promotion Sociale des Aveugles & dispensaires partenaires",
    starts_on: "2027-02-15",
    ends_on: "2027-03-01",
    status: "planned",
    summary:
      "Déploiement d'une équipe de médecins, kinésithérapeutes et infirmiers avec dotation de matériel orthopédique et pharmaceutique.",
  },
  {
    id: 2,
    title: "Mission Soins Primaires & Kinésithérapie — Parakou",
    location: "Parakou, Bénin",
    host_structure: "Centre de Promotion Sociale des Aveugles de Parakou",
    starts_on: "2026-10-12",
    ends_on: "2026-10-26",
    status: "done",
    summary:
      "Consultations de médecine générale, dépistages ophtalmologiques et 240 séances de rééducation fonctionnelle réalisées.",
  },
];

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
  const missions = await getMissions();

  return (
    <div className="bg-white">
      <section className="border-b border-gray-200 bg-solima-pearl">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-solima-red">
            Calendrier &amp; Bilans
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-solima-ink md:text-4xl">
            Nos missions au Bénin
          </h1>
          <p className="mt-3 max-w-2xl text-base text-gray-600">
            Retrouvez les interventions réalisées et les prochaines missions en préparation à
            Parakou et dans le département du Borgou.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="grid gap-6 md:grid-cols-2">
          {missions.map((m) => {
            const isDone = m.status === "done";
            return (
              <article
                key={m.id}
                className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-7 shadow-sm"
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
                    <span className="text-xs font-medium text-gray-500">
                      Du {new Date(m.starts_on).toLocaleDateString("fr-FR")} au{" "}
                      {new Date(m.ends_on).toLocaleDateString("fr-FR")}
                    </span>
                  </div>

                  <h2 className="mt-4 text-xl font-extrabold text-solima-ink">{m.title}</h2>
                  <p className="mt-1.5 text-xs font-semibold text-gray-500">
                    Lieu : {m.location}
                    {m.host_structure ? ` • Structure : ${m.host_structure}` : ""}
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
