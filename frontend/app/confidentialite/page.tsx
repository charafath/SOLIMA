import type { Metadata } from "next";

export const metadata: Metadata = { title: "Politique de confidentialité & RGPD" };

export default function ConfidentialitePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="text-3xl font-extrabold text-solima-ink">
        Confidentialité &amp; Protection des données (RGPD)
      </h1>
      <div className="mt-6 space-y-4 text-sm leading-relaxed text-gray-600">
        <p>
          <strong>Hébergement souverain :</strong> Toutes les données personnelles et médicales sont
          hébergées sur des serveurs situés dans l&apos;Union Européenne avec chiffrement TLS 1.3 en
          transit et chiffrement au repos (AES-256 / Laravel Crypt).
        </p>
        <p>
          <strong>Séparation des données médicales :</strong> L&apos;identité civile des
          bénéficiaires est strictement dissociée des données cliniques, uniquement reliées par un
          code patient anonymisé.
        </p>
        <p>
          <strong>Vos droits :</strong> Vous disposez d&apos;un droit d&apos;accès, de rectification
          et d&apos;effacement de vos données (notamment pour les candidatures bénévoles).
        </p>
      </div>
    </div>
  );
}
