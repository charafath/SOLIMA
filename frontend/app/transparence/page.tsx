import type { Metadata } from "next";

import { SERVER_API_URL } from "@/lib/server-api";
export const metadata: Metadata = {
  title: "Transparence & Documents officiels",
  description: "Rapports moraux, bilans financiers et statuts de l'association SOLIMA.",
};

type PublicDoc = {
  id: number;
  title: string;
  category: string;
  year: number | null;
  file_path: string;
};


const FALLBACK_DOCS: PublicDoc[] = [
  {
    id: 1,
    title: "Statuts officiels de l'association SOLIMA (Mai 2025)",
    category: "statuts",
    year: 2025,
    file_path: "/docs/statuts-solima-2025.pdf",
  },
  {
    id: 2,
    title: "Rapport moral et bilan de terrain — Parakou 2026",
    category: "rapport_moral",
    year: 2026,
    file_path: "/docs/rapport-moral-2026.pdf",
  },
  {
    id: 3,
    title: "Bilan financier annuel certifié 2026",
    category: "bilan_financier",
    year: 2026,
    file_path: "/docs/bilan-financier-2026.pdf",
  },
];

const LABELS: Record<string, string> = {
  statuts: "Statuts",
  rapport_moral: "Rapport moral",
  bilan_financier: "Bilan financier",
};

async function getDocs(): Promise<PublicDoc[]> {
  try {
    const res = await fetch(`${SERVER_API_URL}/public/documents`, { next: { revalidate: 300 } });
    if (!res.ok) return FALLBACK_DOCS;
    const data = (await res.json()) as PublicDoc[];
    return data.length > 0 ? data : FALLBACK_DOCS;
  } catch {
    return FALLBACK_DOCS;
  }
}

export default async function TransparencePage() {
  const docs = await getDocs();

  return (
    <div className="bg-white">
      <section className="border-b border-gray-200 bg-solima-pearl">
        <div className="mx-auto max-w-5xl px-4 py-14">
          <span className="inline-block rounded-full bg-red-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-solima-red">
            Gouvernance &amp; Éthique
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-solima-ink md:text-4xl">
            Espace transparence financière et morale
          </h1>
          <p className="mt-3 max-w-2xl text-base text-gray-600">
            SOLIMA publie chaque année ses statuts, rapports d&apos;activité et comptes certifiés
            afin de garantir une traçabilité totale à ses donateurs et partenaires.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14">
        <div className="space-y-4">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-solima-pearl px-3 py-1 text-xs font-bold text-solima-ink">
                    {LABELS[doc.category] ?? doc.category}
                  </span>
                  {doc.year && (
                    <span className="text-xs font-semibold text-gray-500">Exercice {doc.year}</span>
                  )}
                </div>
                <h2 className="mt-2 text-lg font-bold text-solima-ink">{doc.title}</h2>
              </div>

              <a
                href={doc.file_path}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary shrink-0"
              >
                Télécharger le PDF
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
