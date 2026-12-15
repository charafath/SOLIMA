import type { Metadata } from "next";

export const metadata: Metadata = { title: "Mentions légales" };

export default function MentionsLegalesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-3xl font-extrabold text-solima-ink">Mentions légales</h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-gray-600">
        <p>
          <strong>Éditeur du site :</strong> Association Solidarité Médicale pour l&apos;Afrique
          (SOLIMA), association régie par la loi du 1er juillet 1901, créée en mai 2025.
        </p>
        <p>
          <strong>Zones d&apos;intervention :</strong> France / International (coordination et
          collecte) et République du Bénin (missions médicales et de rééducation, notamment à
          Parakou).
        </p>
        <p>
          <strong>Hébergement :</strong> Interface web hébergée sur Vercel (CDN mondial) ; API et
          base de données PostgreSQL hébergées en région Union Européenne (Francfort).
        </p>
      </div>
    </div>
  );
}
