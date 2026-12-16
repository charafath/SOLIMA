import type { Metadata } from "next";

import { SERVER_API_URL } from "@/lib/server-api";
import PageHero from "@/components/PageHero";
import { Icon, type IconName } from "@/components/icons";
import { getSlots, slotImage } from "@/lib/slots";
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


// Aucune donnée inventée : si l'API est vide ou injoignable, la section reste vide.
const FALLBACK_DOCS: PublicDoc[] = [];

const LABELS: Record<string, string> = {
  statuts: "Statuts",
  rapport_moral: "Rapport moral",
  bilan_financier: "Bilan financier",
};

const TILES: { key: string; icon: IconName; hint: string }[] = [
  { key: "statuts", icon: "shield", hint: "Cadre juridique" },
  { key: "rapport_moral", icon: "file", hint: "Bilan des actions" },
  { key: "bilan_financier", icon: "chart", hint: "Comptes annuels" },
];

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
  const slots = await getSlots();
  const docs = await getDocs();

  return (
    <div className="bg-white">
      <PageHero
        eyebrow="Gouvernance & éthique"
        title={<>Transparence <span className="text-red-400">financière et morale</span></>}
        text="Statuts, rapports et comptes publiés chaque année pour nos donateurs et partenaires."
        image={slotImage(slots, "page-transparence")}
      />

      <section className="relative z-10 mx-auto -mt-8 grid max-w-5xl gap-4 px-4 sm:grid-cols-3">
        {TILES.map((t) => {
          const count = docs.filter((d) => d.category === t.key).length;
          return (
            <div key={t.key} className="flex items-center gap-4 rounded-2xl bg-white p-5 shadow-card ring-1 ring-slate-200/70">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-red-50 text-solima-red"><Icon name={t.icon} className="h-6 w-6" /></span>
              <div>
                <p className="font-bold text-solima-ink">{LABELS[t.key]}</p>
                <p className="text-xs text-slate-500">{count ? `${count} document${count > 1 ? "s" : ""}` : t.hint}</p>
              </div>
            </div>
          );
        })}
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14">
        <div className="space-y-4">
          {!docs.length && <p className="text-sm text-gray-500">Aucun document publié pour le moment.</p>}
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="flex flex-col justify-between gap-4 rounded-2xl bg-white p-5 shadow-card ring-1 ring-slate-200/70 transition hover:shadow-soft sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-solima-pearl text-solima-red"><Icon name="file" className="h-6 w-6" /></span>
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-solima-red">
                      {LABELS[doc.category] ?? doc.category}
                    </span>
                    {doc.year && <span className="text-xs font-semibold text-gray-500">Exercice {doc.year}</span>}
                  </div>
                  <h2 className="mt-1 text-base font-bold text-solima-ink">{doc.title}</h2>
                </div>
              </div>

              <a href={doc.file_path} target="_blank" rel="noopener noreferrer" className="btn-secondary inline-flex shrink-0 items-center gap-2">
                <Icon name="arrow-right" className="h-4 w-4 rotate-90" /> Télécharger le PDF
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
